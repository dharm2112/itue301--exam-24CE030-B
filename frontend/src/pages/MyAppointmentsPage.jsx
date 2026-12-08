import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AppointmentCard from '../components/AppointmentCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../api/api.js'

const STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
]

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ status: 'all', visitType: 'all' })
  const { token, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let isCurrent = true

    const loadAppointments = async () => {
      setLoading(true)
      setError('')

      try {
        const { data } = await api.get('/appointments/my', {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (!Array.isArray(data.appointments)) {
          throw new Error('The appointments response is invalid.')
        }

        if (isCurrent) {
          setAppointments(data.appointments)
        }
      } catch (requestError) {
        if (!isCurrent) {
          return
        }

        if (requestError.response?.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }

        setError('Unable to load your appointments. Please try again.')
      } finally {
        if (isCurrent) {
          setLoading(false)
        }
      }
    }

    loadAppointments()

    return () => {
      isCurrent = false
    }
  }, [token, logout, navigate])

  const visibleAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          (filters.status === 'all' ||
            appointment.status === filters.status) &&
          (filters.visitType === 'all' ||
            appointment.visitType === filters.visitType),
      ),
    [appointments, filters],
  )

  const updateFilter = (event) => {
    const { name, value } = event.target
    setFilters((currentFilters) => ({ ...currentFilters, [name]: value }))
  }

  const handleCancel = async (appointmentNo) => {
    const appointment = appointments.find(
      (item) => item.appointmentNo === appointmentNo,
    )

    if (!appointment) {
      return
    }

    setError('')

    try {
      const { data } = await api.patch(
        `/appointments/${appointment._id}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } },
      )

      if (!data.appointment?._id) {
        throw new Error('The cancellation response is invalid.')
      }

      setAppointments((currentAppointments) =>
        currentAppointments.map((item) =>
          item._id === data.appointment._id ? data.appointment : item,
        ),
      )
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      setError(
        requestError.response?.data?.message ||
          'Unable to cancel this appointment. Please try again.',
      )
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your care timeline</p>
          <h1>My appointments</h1>
          <p className="lead">
            Review upcoming visits and recent appointment activity.
          </p>
        </div>
        <span className="appointment-count">
          {appointments.length}{' '}
          <small>
            {appointments.length === 1 ? 'appointment' : 'appointments'}
          </small>
        </span>
      </div>

      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && appointments.length > 0 && (
        <section className="appointment-filters" aria-label="Filter appointments">
          <label className="field">
            <span>Status</span>
            <select
              name="status"
              onChange={updateFilter}
              value={filters.status}
            >
              <option value="all">All</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Visit type</span>
            <select
              name="visitType"
              onChange={updateFilter}
              value={filters.visitType}
            >
              <option value="all">All</option>
              <option value="in-person">in-person</option>
              <option value="video">video</option>
            </select>
          </label>
        </section>
      )}

      {loading ? (
        <p className="loading-message" role="status">
          Loading your appointments...
        </p>
      ) : !error && appointments.length === 0 ? (
        <section className="empty-state panel">
          <span className="empty-state-icon" aria-hidden="true">
            +
          </span>
          <h2>No appointments yet</h2>
          <p>Book a visit with one of our specialists to see it here.</p>
          <Link className="button button-primary" to="/book">
            Book an appointment
          </Link>
        </section>
      ) : !error && visibleAppointments.length === 0 ? (
        <section className="empty-state panel">
          <h2>No matching appointments</h2>
          <p>Try changing one or both filters to see more results.</p>
        </section>
      ) : !error ? (
        <section className="appointment-grid" aria-label="Appointment list">
          {visibleAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              {...appointment}
              onCancel={handleCancel}
            />
          ))}
        </section>
      ) : null}
    </main>
  )
}

export default MyAppointmentsPage
