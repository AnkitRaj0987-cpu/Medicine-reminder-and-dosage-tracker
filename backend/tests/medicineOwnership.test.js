const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const Medicine = require('../models/Medicine')
const Dose = require('../models/Dose')

const PORT = 5011
const BASE_URL = `http://127.0.0.1:${PORT}`

function startApp() {
  const express = require('express')
  const app = express()
  const auth = require('../middleware/authenticate')
  const router = require('../routes/medicineRoutes')

  app.use(express.json())
  app.use('/api/medicines', auth, router)
  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' })
  })

  return new Promise((resolve) => {
    const server = app.listen(PORT, () => resolve(server))
  })
}

function parseCookie(headers) {
  const cookies = headers['set-cookie'] || []
  return Array.isArray(cookies) ? cookies : [cookies]
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch (err) { json = null }
  return { status: res.status, headers: Object.fromEntries(res.headers.entries()), json, text }
}

async function run() {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret'
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medora_auth_test')
  const server = await startApp()

  const emailA = `owner-a-${Date.now()}@example.com`
  const emailB = `owner-b-${Date.now()}@example.com`
  const passA = 'StrongPass!123'
  const passB = 'AnotherPass!456'

  const userA = await User.create({
    fullName: 'Owner A',
    email: emailA,
    password_hash: await bcrypt.hash(passA, 12),
    role: 'Patient',
  })

  const userB = await User.create({
    fullName: 'Owner B',
    email: emailB,
    password_hash: await bcrypt.hash(passB, 12),
    role: 'Patient',
  })

  try {
    const loginA = await request('/api/auth/login', {
      method: 'POST',
      body: { email: emailA, password: passA },
    })
    assert.equal(loginA.status, 404, 'login route not mounted in this isolated test')

    const tokenA = require('jsonwebtoken').sign({ userId: String(userA._id), jti: `session-${String(userA._id)}-a` }, process.env.JWT_SECRET, { expiresIn: '1h' })
    const tokenB = require('jsonwebtoken').sign({ userId: String(userB._id), jti: `session-${String(userB._id)}-b` }, process.env.JWT_SECRET, { expiresIn: '1h' })

    const medA = await Medicine.create({
      userId: userA._id,
      name: 'Owner A Medicine',
      dosageAmount: '500',
      dosageUnit: 'mg',
      dosageForm: 'tablet',
      dosage: '500 mg · 1 tablet',
      time: '08:00 AM',
      frequency: 'once-daily',
      instruction: 'Take with meals',
      quantity: 30,
      active: true,
      status: 'active',
    })

    await Dose.create({
      medicineId: medA._id,
      userId: userA._id,
      scheduledTime: medA.time,
      scheduledDate: '2026-08-30',
      status: 'UPCOMING',
    })

    const listA = await request('/api/medicines', {
      headers: { Cookie: `medora_token=${tokenA}` },
    })
    assert.equal(listA.status, 200, 'user A can list their medicines')

    const listB = await request('/api/medicines', {
      headers: { Cookie: `medora_token=${tokenB}` },
    })
    assert.equal(listB.status, 200, 'user B can list their medicines')
    assert.equal(listB.json.length, 0, 'user B should not see user A medicine')

    const invalidId = await request('/api/medicines/not-a-valid-id', {
      method: 'PUT',
      headers: { Cookie: `medora_token=${tokenA}` },
      body: { name: 'Updated name' },
    })
    assert.equal(invalidId.status, 400, 'invalid medicine id should be rejected')

    const updateByWrongUser = await request(`/api/medicines/${medA._id.toString()}`, {
      method: 'PUT',
      headers: { Cookie: `medora_token=${tokenB}` },
      body: { name: 'Hacked update' },
    })
    assert.equal(updateByWrongUser.status, 404, 'user B should not update user A medicine')

    const deleteByWrongUser = await request(`/api/medicines/${medA._id.toString()}`, {
      method: 'DELETE',
      headers: { Cookie: `medora_token=${tokenB}` },
    })
    assert.equal(deleteByWrongUser.status, 404, 'user B should not delete user A medicine')

    const updateWithBlankName = await request(`/api/medicines/${medA._id.toString()}`, {
      method: 'PUT',
      headers: { Cookie: `medora_token=${tokenA}` },
      body: { name: '   ' },
    })
    assert.equal(updateWithBlankName.status, 400, 'blank name should be rejected')

    const updateWithNoFields = await request(`/api/medicines/${medA._id.toString()}`, {
      method: 'PUT',
      headers: { Cookie: `medora_token=${tokenA}` },
      body: { userId: userB._id.toString(), ownerId: userB._id.toString() },
    })
    assert.equal(updateWithNoFields.status, 400, 'client-owned userId fields should be ignored and rejected')

    const finalCheck = await Medicine.findOne({ _id: medA._id, userId: userA._id }).lean()
    assert.ok(finalCheck, 'user A medicine remains intact after validation checks')

    console.log('medicine ownership and validation tests passed')
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
    await mongoose.disconnect()
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
