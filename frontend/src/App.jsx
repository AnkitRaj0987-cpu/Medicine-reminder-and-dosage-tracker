import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import Dashboard from './pages/Dashboard'
import History from './pages/History'
import Medicines from './pages/Medicines'
import Caregiver from './pages/Caregiver'
import Settings from './pages/Settings'
import ComingSoon from './pages/ComingSoon'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/"           element={<Dashboard />} />
          <Route path="/medicines"  element={<Medicines />} />
          <Route path="/history"    element={<History />} />
          <Route path="/caregiver"  element={<Caregiver />} />
          <Route path="/settings"   element={<Settings />} />
          <Route path="*"           element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
