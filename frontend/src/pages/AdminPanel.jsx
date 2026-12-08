import { useEffect, useState } from 'react'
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

function AdminPanel() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingKey, setSavingKey] = useState('')
  const { token, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let isCurrent = true

    const loadDashboard = async () => {
      setLoading(true)
      setError('')

      try {
        const { data } = await api.get('/admin/overview', {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (
          !Array.isArray(data.doctors) ||
          !Array.isArray(data.patients) ||
          !Array.isArray(data.appointments)
        ) {
          throw new Error('The admin dashboard response is invalid.')
        }

        if (isCurrent) {
          setDashboard(data)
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
            'Unable to load the admin dashboard. Please try again.',
        )
      } finally {
        if (isCurrent) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      isCurrent = false
    }
  }, [token, logout, navigate])

  const updateDoctorAvailability = async (doctor) => {
    if (savingKey) {
      return
    }

    setError('')
    setSavingKey(`doctor-${doctor._id}`)

    try {
      const { data } = await api.patch(
        `/admin/doctors/${doctor._id}/availability`,
        { isAvailable: !doctor.isAvailable },
        { headers: { Authorization: `Bearer ${token}` } },
      )

      setDashboard((current) => {
        const doctors = current.doctors.map((item) =>
          item._id === data.doctor._id
            ? { ...item, isAvailable: data.doctor.isAvailable }
            : item,
        )

        return {
          ...current,
          doctors,
          stats: {
            ...current.stats,
            availableDoctors: doctors.filter(
              (item) => item.active && item.isAvailable,
            ).length,
          },
        }
      })
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      setError(
        requestError.response?.data?.message ||
          'Unable to update doctor availability.',
      )
    } finally {
      setSavingKey('')
    }
  }

  const updateAppointmentStatus = async (appointment, status) => {
    if (savingKey || status === appointment.status) {
      return
    }

    setError('')
    setSavingKey(`appointment-${appointment._id}`)

    try {
      await api.patch(
        `/admin/appointments/${appointment._id}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } },
      )

      setDashboard((current) => {
        const appointments = current.appointments.map((item) =>
          item._id === appointment._id ? { ...item, status } : item,
        )

        return {
          ...current,
          appointments,
          stats: {
            ...current.stats,
            bookedAppointments: appointments.filter(
              (item) => item.status === 'booked',
            ).length,
            completedAppointments: appointments.filter(
              (item) => item.status === 'completed',
            ).length,
          },
        }
      })
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      setError(
        requestError.response?.data?.message ||
          'Unable to update appointment status.',
      )
    } finally {
      setSavingKey('')
    }
  }

  const stats = dashboard?.stats

  return (
    <main className="page-shell admin-panel">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Clinic administration</p>
          <h1>Admin dashboard</h1>
          <p className="lead">
            Manage clinic availability and appointments, and review patient
            records.
          </p>
        </div>
        <span className="heading-icon" aria-hidden="true">
          A
        </span>
      </div>

      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="loading-message" role="status">
          Loading clinic records...
        </p>
      ) : dashboard ? (
        <>
          <section className="admin-summary-grid" aria-label="Clinic totals">
            <article className="admin-summary-card">
              <span>Doctors</span>
              <strong>{stats.doctors}</strong>
            </article>
            <article className="admin-summary-card">
              <span>Available doctors</span>
              <strong>{stats.availableDoctors}</strong>
            </article>
            <article className="admin-summary-card">
              <span>Patients</span>
              <strong>{stats.patients}</strong>
            </article>
            <article className="admin-summary-card">
              <span>Appointments</span>
              <strong>{stats.appointments}</strong>
            </article>
            <article className="admin-summary-card">
              <span>Booked</span>
              <strong>{stats.bookedAppointments}</strong>
            </article>
            <article className="admin-summary-card">
              <span>Completed</span>
              <strong>{stats.completedAppointments}</strong>
            </article>
          </section>

          <section className="admin-section" aria-labelledby="admin-doctors">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Clinic directory</p>
                <h2 id="admin-doctors">Doctors</h2>
              </div>
              <span>{dashboard.doctors.length} total</span>
            </div>
            {dashboard.doctors.length === 0 ? (
              <p className="muted-copy">No doctors are registered.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Specialty</th>
                      <th>Fee</th>
                      <th>Availability</th>
                      <th>Account</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.doctors.map((doctor) => (
                      <tr key={doctor._id}>
                        <td>{doctor.name}</td>
                        <td>{doctor.email || 'Not available'}</td>
                        <td>{doctor.specialty}</td>
                        <td>₹{doctor.consultationFee}</td>
                        <td>
                          <button
                            className="button button-outline button-small"
                            disabled={Boolean(savingKey) || !doctor.active}
                            onClick={() => updateDoctorAvailability(doctor)}
                            type="button"
                          >
                            {savingKey === `doctor-${doctor._id}`
                              ? 'Saving...'
                              : doctor.isAvailable
                                ? 'Available'
                                : 'Unavailable'}
                          </button>
                        </td>
                        <td>{doctor.active ? 'Active' : 'Inactive'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-section" aria-labelledby="admin-patients">
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Registered accounts</p>
                <h2 id="admin-patients">Patients</h2>
              </div>
              <span>{dashboard.patients.length} total</span>
            </div>
            {dashboard.patients.length === 0 ? (
              <p className="muted-copy">No patients are registered.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.patients.map((patient) => (
                      <tr key={patient._id}>
                        <td>{patient.name}</td>
                        <td>{patient.email}</td>
                        <td>{patient.phone || 'Not provided'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section
            className="admin-section"
            aria-labelledby="admin-appointments"
          >
            <div className="admin-section-heading">
              <div>
                <p className="eyebrow">Clinic schedule</p>
                <h2 id="admin-appointments">Appointments</h2>
              </div>
              <span>{dashboard.appointments.length} total</span>
            </div>
            {dashboard.appointments.length === 0 ? (
              <p className="muted-copy">No appointments have been booked.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Appointment</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date &amp; time</th>
                      <th>Visit</th>
                      <th>Fee</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.appointments.map((appointment) => (
                      <tr key={appointment._id}>
                        <td>{appointment.appointmentNo}</td>
                        <td>
                          {appointment.patientName}
                          {appointment.patientEmail && (
                            <small className="admin-cell-secondary">
                              {appointment.patientEmail}
                            </small>
                          )}
                        </td>
                        <td>
                          {appointment.doctorName}
                          {appointment.doctorSpecialty && (
                            <small className="admin-cell-secondary">
                              {appointment.doctorSpecialty}
                            </small>
                          )}
                        </td>
                        <td>
                          {formatDate(appointment.date)} {appointment.timeSlot}
                        </td>
                        <td>{appointment.visitType}</td>
                        <td>₹{appointment.fee}</td>
                        <td>
                          <select
                            aria-label={`Status for ${appointment.appointmentNo}`}
                            className="admin-status-select"
                            disabled={Boolean(savingKey)}
                            onChange={(event) =>
                              updateAppointmentStatus(
                                appointment,
                                event.target.value,
                              )
                            }
                            value={appointment.status}
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </main>
  )
}

export default AdminPanel
