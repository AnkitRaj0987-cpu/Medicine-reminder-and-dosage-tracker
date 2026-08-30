const assert = require('node:assert/strict')
const express = require('express')
const mongoose = require('mongoose')
const http = require('node:http')
const User = require('../models/User')
const authMiddleware = require('../middleware/authenticate')
const authRoutes = require('../routes/authRoutes')

const PORT = 4010
const BASE_URL = `http://127.0.0.1:${PORT}`

function startTestApp() {
  const app = express()
  app.use(express.json())
  app.use('/api/auth', authRoutes)
  app.use('/api/protected', authMiddleware, (req, res) => {
    res.json({ ok: true, userId: req.userId.toString() })
  })

  app.use((err, req, res, next) => {
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' })
  })

  return new Promise((resolve) => {
    const server = app.listen(PORT, () => resolve(server))
  })
}

function parseSetCookie(headers) {
  const setCookie = headers['set-cookie']
  if (!setCookie) return []
  if (Array.isArray(setCookie)) return setCookie
  return [setCookie]
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) }
  const body = options.body
  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch (err) { json = null }

  return {
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    json,
    text,
  }
}

async function withFreshUser(email, fullName = 'Test User') {
  await User.deleteMany({ email })
  return { email, fullName }
}

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medora')
  const server = await startTestApp()

  const email = `auth-${Date.now()}@example.com`
  const password = 'SecurePass!123'

  try {
    const registerRes = await request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        fullName: 'Test User',
        email,
        password,
      },
    })

    assert.equal(registerRes.status, 201, 'registration should be successful')
    assert.ok(registerRes.json && registerRes.json.user, 'user payload should be returned')
    assert.equal(registerRes.json.user.email, email)
    assert.ok(parseSetCookie(registerRes.headers).length > 0, 'registration should set auth cookie')

    const duplicateRes = await request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        fullName: 'Another User',
        email,
        password: 'OtherPass!456',
      },
    })

    assert.equal(duplicateRes.status, 409, 'duplicate registration should be rejected')

    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        email,
        password,
      },
    })

    assert.equal(loginRes.status, 200, 'login should be successful')
    const loginCookies = parseSetCookie(loginRes.headers)
    assert.ok(loginCookies.length > 0, 'login should set auth cookie')

    const protectedRes = await request('/api/protected', {
      headers: {
        Cookie: loginCookies.join('; '),
      },
    })

    assert.equal(protectedRes.status, 200, 'authenticated request should pass')
    assert.ok(protectedRes.json && protectedRes.json.ok, 'authenticated request should return ok')

    const wrongPasswordRes = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        email,
        password: 'wrong-password',
      },
    })

    assert.equal(wrongPasswordRes.status, 401, 'wrong password should be rejected')

    const noCookieRes = await request('/api/protected')
    assert.equal(noCookieRes.status, 401, 'unauthenticated request should be rejected')

    const logoutRes = await request('/api/auth/logout', {
      method: 'POST',
      headers: {
        Cookie: loginCookies.join('; '),
      },
    })

    assert.equal(logoutRes.status, 200, 'logout should succeed')
    const logoutCookies = parseSetCookie(logoutRes.headers)
    assert.ok(logoutCookies.some((cookie) => /medora_token=;|medora_token=/.test(cookie)), 'logout should clear auth cookie')

    const afterLogoutRes = await request('/api/protected', {
      headers: {
        Cookie: loginCookies.join('; '),
      },
    })

    assert.equal(afterLogoutRes.status, 401, 'logout should invalidate the session')

    console.log('auth tests passed')
  } finally {
    await User.deleteMany({ email })
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
    await mongoose.disconnect()
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
