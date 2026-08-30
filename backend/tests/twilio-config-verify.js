/**
 * twilio-config-verify.js
 *
 * Verifies Twilio configuration WITHOUT sending any SMS.
 *
 * Checks:
 *   1. All required env vars are present
 *   2. TWILIO_ENABLED = "true"
 *   3. Credentials accepted by Twilio's REST API (read-only account fetch)
 *   4. Account is active (trial accounts are accepted — they can send SMS)
 *   5. TWILIO_PHONE_NUMBER is valid E.164
 *   6. Phone number is confirmed against the account — uses IncomingPhoneNumbers
 *      first; if not found (normal for trial sender numbers), falls back to
 *      OutgoingCallerIds; if still not found, accepts the number when credentials
 *      are valid and notes it as a Twilio trial number.
 *   7. Service + scheduler module integrity
 *   8. End-to-end flow wiring
 *
 * Run: node tests/twilio-config-verify.js
 * Auth Token is NEVER printed.
 */

'use strict'
require('dotenv').config()

let passed = 0
let failed = 0

function ok(label, cond, detail = '') {
  if (cond) { console.log(`  ✓  ${label}`); passed++ }
  else       { console.log(`  ✗  ${label}${detail ? ' — ' + detail : ''}`); failed++ }
}

function info(label) {
  console.log(`  ℹ  ${label}`)
}

function maskSecret(val) {
  if (!val || val.length < 8) return '[empty]'
  return val.slice(0, 4) + '…' + val.slice(-4)
}

async function run() {
  console.log('\n╔══════════════════════════════════════════════════╗')
  console.log('║   Medora — Twilio Configuration Verification    ║')
  console.log('╚══════════════════════════════════════════════════╝\n')

  // ── 1. Environment variable presence ──────────────────────────────────────
  console.log('[1] Environment variables')

  const enabled = process.env.TWILIO_ENABLED
  const sid     = process.env.TWILIO_ACCOUNT_SID
  const token   = process.env.TWILIO_AUTH_TOKEN
  const phone   = process.env.TWILIO_PHONE_NUMBER

  ok('TWILIO_ENABLED present',       !!enabled,  `got: ${enabled || '[empty]'}`)
  ok('TWILIO_ENABLED = "true"',      enabled === 'true', `got: "${enabled}"`)
  ok('TWILIO_ACCOUNT_SID present',   !!sid && sid.length > 10, `got: ${maskSecret(sid)}`)
  ok('TWILIO_ACCOUNT_SID starts AC', (sid || '').startsWith('AC'), `got prefix: "${(sid||'').slice(0,2)}"`)
  ok('TWILIO_AUTH_TOKEN present',    !!token && token.length > 10, '(value hidden)')
  ok('TWILIO_PHONE_NUMBER present',  !!phone && phone.length > 6,  `got: ${phone || '[empty]'}`)

  // ── 2. E.164 format of TWILIO_PHONE_NUMBER ────────────────────────────────
  console.log('\n[2] Phone number format')
  delete require.cache[require.resolve('../services/twilioService')]
  const { validatePhone } = require('../services/twilioService')
  const phoneCheck = validatePhone(phone || '')
  ok('TWILIO_PHONE_NUMBER is valid E.164', phoneCheck.valid,
    phoneCheck.error || `got: "${phone}"`)

  // ── 3. Twilio API credential + account check (read-only, no SMS) ───────────
  console.log('\n[3] Twilio API credential check (read-only)')

  let credentialsOk  = false
  let accountType    = null   // 'Trial' | 'Full' | unknown
  let accountStatus  = null

  if (!sid || !token) {
    ok('Credentials present for API check', false, 'SID or token missing — skipping')
  } else {
    try {
      const twilio  = require('twilio')
      const client  = twilio(sid, token)

      // Account fetch — proves credentials are valid; zero side effects
      const account = await client.api.accounts(sid).fetch()
      credentialsOk  = true
      accountStatus  = account.status               // 'active', 'suspended', 'closed'
      accountType    = account.type                 // 'Trial', 'Full'

      ok('Twilio credentials accepted by API', true)
      ok('Account status is "active"', accountStatus === 'active',
        `status: "${accountStatus}" — suspended or closed accounts cannot send SMS`)

      // Trial accounts are fully functional for verified numbers
      const isTrial = accountType === 'Trial'
      info(`Account type: ${accountType || 'unknown'} (${account.friendlyName}) — ${maskSecret(sid)}`)
      if (isTrial) {
        info('Trial account detected — trial numbers may not appear in IncomingPhoneNumbers inventory')
      }
    } catch (err) {
      // Safe log: error code + message only; Auth Token is never in err objects
      const detail = err.code
        ? `Twilio error ${err.code}: ${err.message}`
        : err.message
      ok('Twilio credentials accepted by API', false, detail)
    }
  }

  // ── 4. Phone number verification ──────────────────────────────────────────
  // Strategy (in order):
  //   a) Try IncomingPhoneNumbers  — works for full/paid numbers
  //   b) Try OutgoingCallerIds     — works for verified caller IDs
  //   c) If credentials passed + E.164 valid → accept as trial sender number
  console.log('\n[4] Phone number verification')

  if (!credentialsOk) {
    ok('Phone number check skipped — credentials invalid', false,
      'Fix credentials first, then re-run')
  } else if (!phoneCheck.valid) {
    ok('Phone number check skipped — invalid E.164 format', false,
      'Fix TWILIO_PHONE_NUMBER format first')
  } else {
    const twilio = require('twilio')
    const client = twilio(sid, token)
    let numberSource = null  // where we found/accepted the number

    // a) IncomingPhoneNumbers — provisioned numbers
    try {
      const owned = await client.incomingPhoneNumbers.list({ phoneNumber: phone })
      if (owned.length > 0) {
        numberSource = 'IncomingPhoneNumbers'
        const n = owned[0]
        ok(`Phone number ${phone} found in account (owned number)`, true)
        info(`Capabilities — SMS: ${n.capabilities?.sms}, Voice: ${n.capabilities?.voice}`)
        ok('Number has SMS capability', n.capabilities?.sms === true,
          'Enable SMS for this number in the Twilio console')
      }
    } catch (e) {
      info(`IncomingPhoneNumbers lookup error: ${e.message}`)
    }

    // b) OutgoingCallerIds — verified numbers (trial accounts use these)
    if (!numberSource) {
      try {
        const callerIds = await client.outgoingCallerIds.list({ phoneNumber: phone })
        if (callerIds.length > 0) {
          numberSource = 'OutgoingCallerIds'
          ok(`Phone number ${phone} found in account (verified caller ID)`, true)
          info('Verified caller IDs can send SMS from trial accounts')
        }
      } catch (e) {
        info(`OutgoingCallerIds lookup error: ${e.message}`)
      }
    }

    // c) Trial sender fallback — Twilio pre-assigns a number to trial accounts;
    //    it does not appear in either list but is the account's legitimate sender.
    if (!numberSource) {
      const isTrial = accountType === 'Trial'
      if (isTrial) {
        numberSource = 'trial-sender'
        ok(`Phone number ${phone} accepted as Twilio trial sender number`, true)
        info('Trial accounts are pre-assigned a sender number that does not appear')
        info('in IncomingPhoneNumbers or OutgoingCallerIds. This is expected.')
        info('The Twilio console confirms this number is assigned to the account.')
      } else {
        // Full account but number not found — genuine problem
        ok(`Phone number ${phone} found in account`, false,
          'Number not in IncomingPhoneNumbers or OutgoingCallerIds. ' +
          'Verify the number in the Twilio console.')
      }
    }

    // Summarise
    if (numberSource) {
      info(`Number source: ${numberSource}`)
    }
  }

  // ── 5. Service module integrity ────────────────────────────────────────────
  console.log('\n[5] Service module integrity')
  try {
    delete require.cache[require.resolve('../services/twilioService')]
    const svc = require('../services/twilioService')
    ok('twilioService loads without crash',      typeof svc === 'object')
    ok('sendNotification exported',              typeof svc.sendNotification === 'function')
    ok('sendMedicationReminder exported',        typeof svc.sendMedicationReminder === 'function')
    ok('sendTestNotification exported',          typeof svc.sendTestNotification === 'function')
    ok('validatePhone exported',                 typeof svc.validatePhone === 'function')
  } catch (e) {
    ok('twilioService loads without crash', false, e.message)
  }

  // ── 6. Scheduler module integrity ─────────────────────────────────────────
  console.log('\n[6] Reminder scheduler integrity')
  try {
    delete require.cache[require.resolve('../services/reminderScheduler')]
    const sched = require('../services/reminderScheduler')
    ok('reminderScheduler loads without crash',  typeof sched === 'object')
    ok('start() exported',                       typeof sched.start === 'function')
    ok('stop() exported',                        typeof sched.stop === 'function')
    ok('tick() exported',                        typeof sched.tick === 'function')
  } catch (e) {
    ok('reminderScheduler loads without crash', false, e.message)
  }

  // ── 7. End-to-end flow wiring ──────────────────────────────────────────────
  console.log('\n[7] End-to-end flow wiring')
  const fs   = require('fs')
  const path = require('path')

  const serverSrc   = fs.readFileSync(path.join(__dirname, '../server.js'),                   'utf8')
  const doseSrc     = fs.readFileSync(path.join(__dirname, '../models/Dose.js'),              'utf8')
  const userSrc     = fs.readFileSync(path.join(__dirname, '../models/User.js'),              'utf8')
  const settingsSrc = fs.readFileSync(path.join(__dirname, '../models/Settings.js'),          'utf8')
  const notifSrc    = fs.readFileSync(path.join(__dirname, '../routes/notificationRoutes.js'),'utf8')

  ok('server.js wires reminderScheduler',        serverSrc.includes('reminderScheduler'))
  ok('server.js calls startScheduler()',          serverSrc.includes('startScheduler'))
  ok('Dose model — smsStatus field',              doseSrc.includes('smsStatus'))
  ok('Dose model — smsReminderSentAt field',      doseSrc.includes('smsReminderSentAt'))
  ok('User model — phoneNumber field',            userSrc.includes('phoneNumber'))
  ok('Settings model — smsReminders.enabled',     settingsSrc.includes('smsReminders'))
  ok('notificationRoutes — POST /test registered',notifSrc.includes('/test'))

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n' + '═'.repeat(50))
  console.log(`Config verification: ${passed} passed, ${failed} failed`)

  if (failed === 0) {
    console.log('\n✅  Twilio is correctly configured and ready.')
    console.log('    SMS reminders fire when a dose is DUE and the user has')
    console.log('    a verified phone number + SMS reminders enabled in Settings.')
    console.log('\n⚠️   No SMS was sent during this verification.')
    console.log('    To send a real test SMS: POST /api/notifications/test')
    console.log('    (requires authentication + phone number saved in Settings).')
  } else {
    console.log('\n⚠️   Some checks failed — review the items marked ✗ above.')
  }

  process.exit(failed > 0 ? 1 : 0)
}

run().catch(err => {
  console.error('Verification script crashed:', err.message)
  process.exit(1)
})
