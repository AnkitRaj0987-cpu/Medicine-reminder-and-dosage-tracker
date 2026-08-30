/**
 * twilioService.js
 *
 * Channel-agnostic notification service for Medora.
 * Currently implements SMS via Twilio.
 * WhatsApp can be enabled later by passing channel: 'whatsapp'
 * — no other code needs to change.
 *
 * Environment variables (all read at call time so tests can override process.env):
 *   TWILIO_ENABLED      — 'true' to send real SMS; anything else = demo/log mode
 *   TWILIO_ACCOUNT_SID  — Twilio Account SID (ACxxxx…)
 *   TWILIO_AUTH_TOKEN   — Twilio Auth Token  (never logged)
 *   TWILIO_PHONE_NUMBER — Your Twilio-purchased phone number (+1…)
 */

'use strict'

// ── E.164 phone validation ────────────────────────────────────────────────────
// Accepts +<countryCode><number>, 8–15 digits after the +
const E164_RE = /^\+[1-9]\d{7,14}$/

/**
 * Validate a phone number is in E.164 format.
 * @param {string} phone
 * @returns {{ valid: boolean, error?: string }}
 */
function validatePhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, error: 'Phone number is required.' }
  }
  const trimmed = phone.trim()
  if (!E164_RE.test(trimmed)) {
    return {
      valid: false,
      error: `Phone number must be in E.164 format (e.g. +919876543210). Got: "${trimmed}"`,
    }
  }
  return { valid: true }
}

/**
 * Build a Twilio client lazily — only when TWILIO_ENABLED=true.
 * Returns null (and logs a warning) when not configured.
 * @returns {import('twilio').Twilio | null}
 */
function buildClient() {
  const sid   = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  if (!sid || !token) {
    console.warn('[twilioService] TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN is not set.')
    return null
  }
  // Require inside function so the module loads fine without credentials
  const twilio = require('twilio')
  return twilio(sid, token)
}

/**
 * Low-level send — channel-agnostic.
 *
 * @param {{ channel: 'sms'|'whatsapp', phoneNumber: string, message: string }} opts
 * @returns {Promise<{ success: boolean, sid?: string, error?: string, demo?: boolean }>}
 */
async function sendNotification({ channel = 'sms', phoneNumber, message }) {
  // ── Validate inputs ───────────────────────────────────────────────────────
  const phoneCheck = validatePhone(phoneNumber)
  if (!phoneCheck.valid) {
    return { success: false, error: phoneCheck.error }
  }
  if (!message || typeof message !== 'string' || !message.trim()) {
    return { success: false, error: 'message is required.' }
  }

  const enabled     = process.env.TWILIO_ENABLED === 'true'
  const fromRaw     = process.env.TWILIO_PHONE_NUMBER || ''

  // ── Demo / disabled mode ──────────────────────────────────────────────────
  if (!enabled) {
    console.log(`[twilioService] DEMO ${channel.toUpperCase()}: ${message}`)
    return { success: true, demo: true, sid: 'DEMO' }
  }

  // ── Validate from-number ──────────────────────────────────────────────────
  const fromCheck = validatePhone(fromRaw)
  if (!fromCheck.valid) {
    console.error('[twilioService] TWILIO_PHONE_NUMBER is invalid:', fromRaw)
    return { success: false, error: 'Twilio from-number is not configured correctly.' }
  }

  // ── Build to-address (WhatsApp uses "whatsapp:" prefix) ───────────────────
  const to   = channel === 'whatsapp' ? `whatsapp:${phoneNumber}` : phoneNumber
  const from = channel === 'whatsapp' ? `whatsapp:${fromRaw}`     : fromRaw

  // ── Send via Twilio ───────────────────────────────────────────────────────
  const client = buildClient()
  if (!client) {
    return { success: false, error: 'Twilio client could not be initialised — check credentials.' }
  }

  try {
    const msg = await client.messages.create({ to, from, body: message })
    console.log(`[twilioService] ${channel.toUpperCase()} sent — SID: ${msg.sid}`)
    return { success: true, sid: msg.sid }
  } catch (err) {
    // Safe log: never print the Auth Token (it's in process.env, not in the error)
    console.error(`[twilioService] ${channel.toUpperCase()} failed — code: ${err.code} status: ${err.status} msg: ${err.message}`)
    return { success: false, error: err.message || 'Twilio delivery failed.' }
  }
}

/**
 * High-level helper — formats the medication reminder message and calls sendNotification.
 *
 * @param {{
 *   channel?:       'sms' | 'whatsapp',
 *   phoneNumber:    string,
 *   medicineName:   string,
 *   dosage:         string,
 *   scheduledTime:  string,
 * }} opts
 * @returns {Promise<{ success: boolean, sid?: string, error?: string, demo?: boolean }>}
 */
async function sendMedicationReminder({ channel = 'sms', phoneNumber, medicineName, dosage, scheduledTime }) {
  if (!medicineName) return { success: false, error: 'medicineName is required.' }
  if (!dosage)       return { success: false, error: 'dosage is required.' }
  if (!scheduledTime) return { success: false, error: 'scheduledTime is required.' }

  const message =
    `Medora Reminder: It's time to take ${medicineName} ${dosage}. Scheduled for ${scheduledTime}. Reply STOP to opt out.`

  return sendNotification({ channel, phoneNumber, message })
}

/**
 * Send a test/verification SMS to a user's phone number.
 * Used by the authenticated /api/notifications/test endpoint.
 *
 * @param {{ channel?: string, phoneNumber: string }} opts
 * @returns {Promise<{ success: boolean, sid?: string, error?: string, demo?: boolean }>}
 */
async function sendTestNotification({ channel = 'sms', phoneNumber }) {
  const message =
    'Medora test notification: SMS reminders are configured correctly. Your number is verified.'
  return sendNotification({ channel, phoneNumber, message })
}

module.exports = { sendNotification, sendMedicationReminder, sendTestNotification, validatePhone }
