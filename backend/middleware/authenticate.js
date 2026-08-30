require('dotenv').config()
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { isTokenRevoked } = require('../utils/sessionStore')

function getCookieValue(cookieHeader, name) {
  if (!cookieHeader) return null
  const cookies = cookieHeader.split(';')
  for (const cookie of cookies) {
    const [key, ...valueParts] = cookie.split('=')
    if (key && key.trim() === name) {
      return decodeURIComponent(valueParts.join('='))
    }
  }
  return null
}

async function authenticate(req, res, next) {
  try {
    const token = getCookieValue(req.headers.cookie, 'medora_token')

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      return res.status(500).json({ error: 'Authentication not configured' })
    }

    const payload = jwt.verify(token, secret)
    const jti = payload.jti || payload.sid || payload.userId
    if (isTokenRevoked(jti)) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const user = await User.findById(payload.sub || payload.userId).lean()

    if (!user) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    req.userId = user._id
    req.user = user
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Authentication required' })
  }
}

module.exports = authenticate
