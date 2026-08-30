require('dotenv').config()
const express = require('express')
const bcryptjs = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { revokeToken } = require('../utils/sessionStore')

const router = express.Router()

function buildAuthCookie(token) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 1000 * 60 * 60 * 24,
    path: '/',
  }
}

function signToken(userId) {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET is not configured')
  }
  return jwt.sign({ userId: String(userId), jti: `session-${String(userId)}-${Date.now()}` }, secret, { expiresIn: '24h' })
}

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body || {}

    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'fullName, email, and password are required' })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    if (!normalizedEmail || String(password).length < 8) {
      return res.status(400).json({ error: 'Invalid registration data' })
    }

    const existing = await User.findOne({ email: normalizedEmail }).lean()
    if (existing) {
      return res.status(409).json({ error: 'User already exists' })
    }

    const passwordHash = await bcryptjs.hash(String(password), 12)
    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role: 'Patient',
    })

    const token = signToken(user._id)
    res.cookie('medora_token', token, buildAuthCookie(token))

    return res.status(201).json({
      message: 'Registration successful',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {}

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const normalizedEmail = String(email).trim().toLowerCase()
    const user = await User.findOne({ email: normalizedEmail }).lean()
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const isValid = await bcryptjs.compare(String(password), user.password_hash)
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const token = signToken(user._id)
    res.cookie('medora_token', token, buildAuthCookie(token))

    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    })
  } catch (err) {
    next(err)
  }
})

router.post('/logout', (req, res) => {
  const token = req.headers.cookie ? req.headers.cookie.split(';').find((c) => c.trim().startsWith('medora_token=')) : null
  if (token) {
    const tokenValue = decodeURIComponent(token.trim().split('=')[1])
    try {
      const secret = process.env.JWT_SECRET
      if (secret) {
        const payload = jwt.verify(tokenValue, secret)
        revokeToken(payload.jti || payload.userId)
      }
    } catch (err) {
      // ignore invalid/expired token during logout
    }
  }

  res.clearCookie('medora_token', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
  })
  return res.status(200).json({ message: 'Logged out' })
})

module.exports = router
