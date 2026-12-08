import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import LoginPage from './pages/LoginPage.jsx'
import BookAppointmentPage from './pages/BookAppointmentPage.jsx'
import MyAppointmentsPage from './pages/MyAppointmentsPage.jsx'

const DoctorPanel = lazy(() => import('./pages/DoctorPanel.jsx'))

function App() {
  return (
    <div className="app-shell">
      <NavBar />
      <Suspense
        fallback={
          <main className="page-shell">
            <p className="loading-message">Loading doctor tools...</p>
          </main>
        }
      >
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute>
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute requiredRole="doctor">
                <DoctorPanel />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <footer className="site-footer">
        MediSlot · Clinic appointment demonstration
      </footer>
    </div>
  )
}

export default App
