import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
]

const NEXT_STATUS = {
  booked: { value: 'checked-in', label: 'Check in patient' },
  'checked-in': { value: 'in-consultation', label: 'Start consultation' },
  'in-consultation': { value: 'completed', label: 'Complete consultation' },
}

const statusColorMap = {
  booked: 'status--booked',
  'checked-in': 'status--checked-in',
  'in-consultation': 'status--in-consultation',
  completed: 'status--completed',
  cancelled: 'status--cancelled',
}

function formatDate(date) {
  const parsedDate = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsedDate)
}

function DoctorPanel() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [updatingId, setUpdatingId] = useState('')
  const { token, user, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let isCurrent = true

    const loadAppointments = async () => {
      setLoading(true)
      setError('')

      try {
        const { data } = await api.get('/appointments/doctor', {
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

        setError(
          requestError.response?.data?.message ||
            'Unable to load your appointments. Please try again.',
        )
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
          statusFilter === 'all' || appointment.status === statusFilter,
      ),
    [appointments, statusFilter],
  )

  const counts = useMemo(
    () => ({
      booked: appointments.filter((item) => item.status === 'booked').length,
      inProgress: appointments.filter(
        (item) =>
          item.status === 'checked-in' || item.status === 'in-consultation',
      ).length,
      completed: appointments.filter((item) => item.status === 'completed')
        .length,
    }),
    [appointments],
  )

  const advanceAppointment = async (appointment) => {
    const next = NEXT_STATUS[appointment.status]
    if (!next || updatingId) {
      return
    }

    setError('')
    setUpdatingId(appointment._id)

    try {
      const { data } = await api.patch(
        `/appointments/${appointment._id}/status`,
        { status: next.value },
        { headers: { Authorization: `Bearer ${token}` } },
      )

      if (!data.appointment?._id) {
        throw new Error('The appointment update response is invalid.')
      }

      setAppointments((currentAppointments) =>
        currentAppointments.map((item) =>
          item._id === data.appointment._id
            ? { ...item, ...data.appointment }
            : item,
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
          'Unable to update this appointment. Please try again.',
      )
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Clinical workspace</p>
          <h1>{user?.name ? `Welcome, ${user.name}` : 'Doctor panel'}</h1>
          <p className="lead">
            Review your patients and manage each appointment through its care
            stages.
          </p>
        </div>
        <span className="heading-icon" aria-hidden="true">
          ✓
        </span>
      </div>

      <section className="doctor-summary" aria-label="Appointment summary">
        <article className="doctor-summary-card">
          <span>Total appointments</span>
          <strong>{appointments.length}</strong>
        </article>
        <article className="doctor-summary-card">
          <span>Waiting for check-in</span>
          <strong>{counts.booked}</strong>
        </article>
        <article className="doctor-summary-card">
          <span>In progress</span>
          <strong>{counts.inProgress}</strong>
        </article>
        <article className="doctor-summary-card">
          <span>Completed</span>
          <strong>{counts.completed}</strong>
        </article>
      </section>

      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && appointments.length > 0 && (
        <section className="appointment-filters" aria-label="Filter appointments">
          <label className="field">
            <span>Appointment status</span>
            <select
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              <option value="all">All appointments</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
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
          <p>Patient bookings assigned to you will appear here.</p>
        </section>
      ) : !error && visibleAppointments.length === 0 ? (
        <section className="empty-state panel">
          <h2>No matching appointments</h2>
          <p>Choose another status to see more appointments.</p>
        </section>
      ) : !error ? (
        <section className="appointment-grid" aria-label="Your appointments">
          {visibleAppointments.map((appointment) => {
            const next = NEXT_STATUS[appointment.status]
            const statusClass =
              statusColorMap[appointment.status] ?? 'status--unknown'

            return (
              <article
                className="appointment-card doctor-appointment-card"
                key={appointment._id}
              >
                <div className="appointment-card-heading">
                  <div>
                    <p className="eyebrow">Appointment number</p>
                    <h3>{appointment.appointmentNo}</h3>
                  </div>
                  <span className={`status-badge ${statusClass}`}>
                    {appointment.status}
                  </span>
                </div>

                <dl className="appointment-details">
                  <div>
                    <dt>Patient</dt>
                    <dd>{appointment.patientName}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{appointment.patientEmail || 'Not provided'}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{appointment.patientPhone || 'Not provided'}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{formatDate(appointment.date)}</dd>
                  </div>
                  <div>
                    <dt>Time</dt>
                    <dd>{appointment.timeSlot}</dd>
                  </div>
                  <div>
                    <dt>Visit type</dt>
                    <dd>{appointment.visitType}</dd>
                  </div>
                  <div>
                    <dt>Specialty</dt>
                    <dd>{appointment.doctorSpecialty}</dd>
                  </div>
                  <div>
                    <dt>Fee</dt>
                    <dd>₹{appointment.fee}</dd>
                  </div>
                </dl>

                {next && (
                  <button
                    className="button button-primary button-small"
                    disabled={updatingId === appointment._id}
                    onClick={() => advanceAppointment(appointment)}
                    type="button"
                  >
                    {updatingId === appointment._id
                      ? 'Updating...'
                      : next.label}
                  </button>
                )}
              </article>
            )
          })}
        </section>
      ) : null}
    </main>
  )
}

export default DoctorPanel
