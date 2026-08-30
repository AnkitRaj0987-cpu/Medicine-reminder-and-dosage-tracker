import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import RequireAuth from './components/RequireAuth'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import Medicines from './pages/Medicines'
import Caregiver from './pages/Caregiver'
import Settings from './pages/Settings'
import Visualizations from './pages/Visualizations'
import Login from './pages/Login'
import Register from './pages/Register'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/visualizations" element={<Visualizations />} />
            <Route path="/history" element={<History />} />
            <Route path="/caregiver" element={<Caregiver />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
