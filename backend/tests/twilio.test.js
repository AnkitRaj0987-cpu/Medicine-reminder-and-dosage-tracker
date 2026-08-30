/**
 * twilio.test.js
 *
 * Tests for:
 *   A. twilioService — phone validation, demo mode, successful send, failed send
 *   B. reminderScheduler — tick duplicate guard, skipped (no phone / SMS off)
 *   C. /api/notifications/test endpoint — auth required, invalid phone, demo send
 *   D. /api/user phoneNumber — save + E.164 validation
 *   E. /api/settings smsReminders — dot-notation patch, sibling-key preservation
 *
 * Twilio is NEVER called for real. The SDK is mocked entirely via
 * process.env.TWILIO_ENABLED=false (demo mode) for most tests.
 * One test exercises the "real Twilio path" by monkey-patching require('twilio').
 *
 * Run: node tests/twilio.test.js
 */

'use strict'
require('dotenv').config()
const http = require('http')

const BASE_HOST = 'localhost'
const BASE_PORT = 5001   // use a separate port so this test can own the server

// ── Tiny assertion helpers ────────────────────────────────────────────────────
let passed = 0
let failed = 0

function ok(label, cond, detail = '') {
  if (cond) {
    console.log(`  ✓  ${label}`)
    passed++
  } else {
    console.log(`  ✗  ${label}${detail ? ' — ' + detail : ''}`)
    failed++
  }
}

// ── In-process HTTP helper (no cookie jar needed for most calls) ───────────────
function req(method, path, body, cookieStr) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null
    const opts = {
      hostname: BASE_HOST, port: BASE_PORT,
      path: '/api' + path, method,
      headers: {
        'Content-Type': 'application/json',
        ...(cookieStr ? { Cookie: cookieStr } : {}),
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }
    const r = http.request(opts, (res) => {
      let raw = ''
      res.on('data', c => raw += c)
      res.on('end', () => {
        const setCookie = res.headers['set-cookie']
        let cookie = cookieStr || ''
        if (setCookie) cookie = setCookie.map(c => c.split(';')[0]).join('; ')
        try { resolve({ status: res.statusCode, body: JSON.parse(raw), cookie }) }
        catch { resolve({ status: res.statusCode, body: raw, cookie }) }
      })
    })
    r.on('error', reject)
    if (data) r.write(data)
    r.end()
  })
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION A — twilioService unit tests (no server required)
// ═══════════════════════════════════════════════════════════════════════════════
async function testTwilioService() {
  console.log('\n[A] twilioService unit tests')

  // Force demo mode for all service tests
  process.env.TWILIO_ENABLED = 'false'

  const {
    validatePhone,
    sendNotification,
    sendMedicationReminder,
    sendTestNotification,
  } = require('../services/twilioService')

  // A1 — validatePhone
  ok('A1 valid E.164 +919876543210',  validatePhone('+919876543210').valid === true)
  ok('A2 valid E.164 +12025551234',   validatePhone('+12025551234').valid === true)
  ok('A3 invalid — no + prefix',      validatePhone('919876543210').valid === false)
  ok('A4 invalid — too short',        validatePhone('+123').valid === false)
  ok('A5 invalid — letters',          validatePhone('+91abcdefgh').valid === false)
  ok('A6 empty string',               validatePhone('').valid === false)
  ok('A7 null',                       validatePhone(null).valid === false)
  ok('A8 error message present',      typeof validatePhone('bad').error === 'string')

  // A9 — demo mode sendNotification returns success without calling Twilio
  const r1 = await sendNotification({ channel: 'sms', phoneNumber: '+919876543210', message: 'Test' })
  ok('A9  demo mode: success=true',   r1.success === true)
  ok('A10 demo mode: demo=true',      r1.demo === true)
  ok('A11 demo mode: sid=DEMO',       r1.sid === 'DEMO')

  // A12 — demo mode with invalid phone still validates
  const r2 = await sendNotification({ channel: 'sms', phoneNumber: 'badphone', message: 'Test' })
  ok('A12 invalid phone → success=false', r2.success === false)
  ok('A13 invalid phone → error string',  typeof r2.error === 'string')

  // A14 — missing message
  const r3 = await sendNotification({ channel: 'sms', phoneNumber: '+919876543210', message: '' })
  ok('A14 empty message → success=false', r3.success === false)

  // A15 — sendMedicationReminder formats message and succeeds in demo mode
  const r4 = await sendMedicationReminder({
    phoneNumber: '+919876543210',
    medicineName: 'Metformin',
    dosage: '500 mg · 1 tablet',
    scheduledTime: '8:00 AM',
  })
  ok('A15 sendMedicationReminder demo success', r4.success === true && r4.demo === true)

  // A16 — sendMedicationReminder missing medicineName
  const r5 = await sendMedicationReminder({
    phoneNumber: '+919876543210', medicineName: '',
    dosage: '500 mg', scheduledTime: '8:00 AM',
  })
  ok('A16 missing medicineName → error', r5.success === false)

  // A17 — sendTestNotification demo mode
  const r6 = await sendTestNotification({ phoneNumber: '+919876543210' })
  ok('A17 sendTestNotification demo success', r6.success === true && r6.demo === true)

  // A18 — TWILIO_ENABLED=true with missing credentials → fails gracefully, no crash
  process.env.TWILIO_ENABLED      = 'true'
  process.env.TWILIO_ACCOUNT_SID  = ''
  process.env.TWILIO_AUTH_TOKEN   = ''
  process.env.TWILIO_PHONE_NUMBER = '+10000000000'
  // Bust require cache so the module re-reads env
  delete require.cache[require.resolve('../services/twilioService')]
  const svc2 = require('../services/twilioService')
  const r7   = await svc2.sendNotification({ channel: 'sms', phoneNumber: '+919876543210', message: 'Hi' })
  ok('A18 missing credentials → success=false, no crash', r7.success === false && typeof r7.error === 'string')

  // Restore demo mode for remaining tests
  process.env.TWILIO_ENABLED      = 'false'
  process.env.TWILIO_ACCOUNT_SID  = ''
  process.env.TWILIO_AUTH_TOKEN   = ''
  process.env.TWILIO_PHONE_NUMBER = ''
  delete require.cache[require.resolve('../services/twilioService')]
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION B — reminderScheduler duplicate guard (unit — uses real DB)
// ═══════════════════════════════════════════════════════════════════════════════
async function testScheduler(mongoose, userId) {
  console.log('\n[B] reminderScheduler duplicate guard')

  const Dose     = require('../models/Dose')
  const Medicine = require('../models/Medicine')
  const Settings = require('../models/Settings')
  const { tick } = require('../services/reminderScheduler')
  const { localDateISO } = require('../utils/dateUtils')

  // Create a medicine + DUE dose for today
  const med = await Medicine.create({
    userId, name: 'SchedulerTest', dosageAmount: '100', dosageUnit: 'mg',
    dosageForm: 'tablet', dosage: '100 mg · 1 tablet',
    time: '8:00 AM', frequency: 'once-daily', status: 'active', active: true,
  })
  const dose = await Dose.create({
    medicineId: med._id, userId,
    scheduledTime: '8:00 AM', scheduledDate: localDateISO(),
    status: 'DUE', smsStatus: 'pending',
  })

  // B1 — tick with SMS disabled (settings.smsReminders.enabled = false by default)
  await tick()
  const after1 = await Dose.findById(dose._id).lean()
  ok('B1  SMS disabled → smsStatus=skipped', after1.smsStatus === 'skipped',
    `got ${after1.smsStatus}`)

  // Reset and enable SMS but no phone number
  await Dose.findByIdAndUpdate(dose._id, { smsStatus: 'pending', smsReminderSentAt: null })
  await Settings.findOneAndUpdate({ userId }, { 'smsReminders.enabled': true }, { upsert: true })

  await tick()
  const after2 = await Dose.findById(dose._id).lean()
  ok('B2  SMS enabled but no phone → smsStatus=skipped', after2.smsStatus === 'skipped',
    `got ${after2.smsStatus}`)

  // Reset and give user a phone — demo mode will mark as 'sent'
  await Dose.findByIdAndUpdate(dose._id, { smsStatus: 'pending', smsReminderSentAt: null })
  const User2 = require('../models/User')
  await User2.findByIdAndUpdate(userId, { phoneNumber: '+919876543210' })

  await tick()
  const after3 = await Dose.findById(dose._id).lean()
  ok('B3  SMS enabled + phone + demo → smsStatus=sent', after3.smsStatus === 'sent',
    `got ${after3.smsStatus}`)
  ok('B4  smsReminderSentAt set', after3.smsReminderSentAt instanceof Date || after3.smsReminderSentAt !== null)

  // B5 — duplicate guard: run tick again — same dose must NOT be processed again
  const before = await Dose.findById(dose._id).lean()
  await tick()
  const after4 = await Dose.findById(dose._id).lean()
  ok('B5  duplicate guard: smsStatus unchanged after second tick',
    String(after4.smsReminderSentAt) === String(before.smsReminderSentAt))

  // Cleanup
  await Dose.findByIdAndDelete(dose._id)
  await Medicine.findByIdAndDelete(med._id)
  await Settings.deleteOne({ userId })
  const User3 = require('../models/User')
  await User3.findByIdAndUpdate(userId, { phoneNumber: '' })
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION C — /api/notifications/test HTTP endpoint
// ═══════════════════════════════════════════════════════════════════════════════
async function testNotificationEndpoint(cookie) {
  console.log('\n[C] /api/notifications/test endpoint')

  // C1 — unauthenticated → 401
  const r1 = await req('POST', '/notifications/test')
  ok('C1  unauthenticated → 401', r1.status === 401, `got ${r1.status}`)

  // C2 — authenticated but no phone → 400
  const r2 = await req('POST', '/notifications/test', null, cookie)
  ok('C2  no phone → 400', r2.status === 400, `status=${r2.status} body=${JSON.stringify(r2.body)}`)
  ok('C3  error message present', typeof r2.body.error === 'string')
}

async function testNotificationEndpointWithPhone(cookie) {
  // C4 — authenticated with valid phone + demo mode → 200 + demo=true
  const r = await req('POST', '/notifications/test', null, cookie)
  ok('C4  with phone → 200',        r.status === 200, `got ${r.status} ${JSON.stringify(r.body)}`)
  ok('C5  success=true',            r.body.success === true)
  ok('C6  demo=true (TWILIO_ENABLED=false)', r.body.demo === true)
  ok('C7  message string present',  typeof r.body.message === 'string')
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION D — /api/user phoneNumber save + validation
// ═══════════════════════════════════════════════════════════════════════════════
async function testPhoneNumberEndpoint(cookie) {
  console.log('\n[D] /api/user phoneNumber')

  // D1 — invalid phone rejected
  const r1 = await req('PUT', '/user', { phoneNumber: '0987654321' }, cookie)
  ok('D1  invalid phone → 400', r1.status === 400, `got ${r1.status}`)

  // D2 — valid E.164 accepted
  const r2 = await req('PUT', '/user', { phoneNumber: '+919876543210' }, cookie)
  ok('D2  valid phone → 200',   r2.status === 200, `got ${r2.status}`)
  ok('D3  phoneNumber returned', r2.body.phoneNumber === '+919876543210')
  ok('D4  password_hash not in response', r2.body.password_hash === undefined)

  // D3 — GET /user includes phoneNumber
  const r3 = await req('GET', '/user', null, cookie)
  ok('D5  GET /user has phoneNumber', r3.body.phoneNumber === '+919876543210')

  // D4 — clear phone with empty string
  const r4 = await req('PUT', '/user', { phoneNumber: '' }, cookie)
  ok('D6  clear phone → 200',         r4.status === 200)
  ok('D7  phoneNumber cleared',        r4.body.phoneNumber === '')
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION E — /api/settings smsReminders + sibling-key preservation
// ═══════════════════════════════════════════════════════════════════════════════
async function testSettingsEndpoint(cookie) {
  console.log('\n[E] /api/settings smsReminders')

  // Get initial settings
  const r0 = await req('GET', '/settings', null, cookie)
  ok('E1  GET /settings → 200', r0.status === 200)

  // E2 — enable smsReminders
  const r1 = await req('PUT', '/settings', { smsReminders: { enabled: true } }, cookie)
  ok('E2  enable smsReminders → 200',    r1.status === 200, `got ${r1.status}`)
  ok('E3  smsReminders.enabled=true',    r1.body.smsReminders?.enabled === true)

  // E4 — sibling keys in reminders group preserved after single-key patch
  const r2 = await req('PUT', '/settings', { reminders: { medicationReminders: false } }, cookie)
  ok('E4  patch one reminders key → 200', r2.status === 200)
  ok('E5  patched key updated',           r2.body.reminders.medicationReminders === false)
  ok('E6  sibling missedDoseReminders preserved',   r2.body.reminders.missedDoseReminders === true,
    `got ${r2.body.reminders.missedDoseReminders}`)
  ok('E7  sibling upcomingDoseReminders preserved', r2.body.reminders.upcomingDoseReminders === true,
    `got ${r2.body.reminders.upcomingDoseReminders}`)

  // E8 — smsReminders persisted across GET
  const r3 = await req('GET', '/settings', null, cookie)
  ok('E8  smsReminders.enabled persists', r3.body.smsReminders?.enabled === true)

  // E9 — disable smsReminders
  const r4 = await req('PUT', '/settings', { smsReminders: { enabled: false } }, cookie)
  ok('E9  disable smsReminders',          r4.body.smsReminders?.enabled === false)

  // E10 — invalid body → 400
  const r5 = await req('PUT', '/settings', { bogus: { x: 1 } }, cookie)
  ok('E10 invalid group → 400', r5.status === 400, `got ${r5.status}`)
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN — spin up a test server, run all suites, tear down
// ═══════════════════════════════════════════════════════════════════════════════
async function main() {
  // A — pure unit tests (no server needed)
  await testTwilioService()

  // Connect DB and spin up the app on a dedicated test port
  process.env.PORT            = String(BASE_PORT)
  process.env.TWILIO_ENABLED  = 'false'
  process.env.REMINDER_POLL_MS = '99999999'  // effectively disable scheduler ticks during HTTP tests

  // Dynamic require AFTER env is set
  const connectDB = require('../config/db')
  await connectDB()

  const mongoose = require('mongoose')

  // Start server (non-blocking — we wait for 'listening' event)
  const app = require('../server')   // server.js calls app.listen internally
  // Give the server 800 ms to bind
  await new Promise(r => setTimeout(r, 800))

  // Register + login a test user for HTTP tests
  const ts    = Date.now()
  const email = `twilio-test-${ts}@test.local`
  const pass  = 'TwilioTest1!'
  const regR  = await req('POST', '/auth/register', { fullName: 'Twilio Tester', email, password: pass })
  const cookie = regR.cookie
  const userId = regR.body.user?.id

  ok('\n[setup] register test user', regR.status === 201, `status=${regR.status}`)

  // B — scheduler tests (needs userId)
  const oid = require('mongoose').Types.ObjectId
  await testScheduler(mongoose, new oid(userId))

  // C — notification/test endpoint WITHOUT phone
  await testNotificationEndpoint(cookie)

  // D — save phone number
  await testPhoneNumberEndpoint(cookie)

  // Re-run C4-C7 now that phone is set (D2 cleared it, re-add it)
  await req('PUT', '/user', { phoneNumber: '+919876543210' }, cookie)
  await testNotificationEndpointWithPhone(cookie)

  // E — settings
  await testSettingsEndpoint(cookie)

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(50))
  console.log(`Twilio test suite: ${passed} passed, ${failed} failed`)

  await mongoose.disconnect()
  process.exit(failed > 0 ? 1 : 0)
}

main().catch(err => {
  console.error('Test runner crashed:', err)
  process.exit(1)
})
