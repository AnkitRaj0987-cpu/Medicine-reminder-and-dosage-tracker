require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require("path")
const connectDB = require('./config/db')
const authMiddleware = require('./middleware/authenticate')
const app = express()
// ── Connect DB ────────────────────────────────────────────────────────────────
connectDB()

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:4173'],
  credentials: true,
}))
app.use(express.json())

// ── Public routes ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use('/api/auth', require('./routes/authRoutes'))

// ── Protected routes ──────────────────────────────────────────────────────────
app.use('/api/user',          authMiddleware, require('./routes/userRoutes'))
app.use('/api/dashboard',     authMiddleware, require('./routes/dashboardRoutes'))
app.use('/api/medicines',     authMiddleware, require('./routes/medicineRoutes'))
app.use('/api/doses',         authMiddleware, require('./routes/doseRoutes'))
app.use('/api/history',       authMiddleware, require('./routes/historyRoutes'))
app.use('/api/adherence',     authMiddleware, require('./routes/adherenceRoutes'))
app.use('/api/notifications', authMiddleware, require('./routes/notificationRoutes'))
app.use('/api/caregiver',     authMiddleware, require('./routes/caregiverRoutes'))
app.use('/api/settings',      authMiddleware, require('./routes/settingsRoutes'))


// Serve React frontend
app.use(express.static(path.join(__dirname, '../frontend/dist')))

app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'))
})

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(err.stack || err.message)
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' })
})

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`Medora API running on port ${PORT}`)

  // ── SMS Reminder Scheduler ─────────────────────────────────────────────────
  // Starts after the server is listening so DB is guaranteed connected.
  // Safe when TWILIO_ENABLED=false — scheduler runs but sends demo log only.
  const { start: startScheduler } = require('./services/reminderScheduler')
  startScheduler()
})
