import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
]

function getLocalDateValue() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${today.getFullYear()}-${month}-${day}`
}

function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([])
  const [doctorsLoading, setDoctorsLoading] = useState(true)
  const [doctorsError, setDoctorsError] = useState('')
  const [form, setForm] = useState({
    doctorId: '',
    date: '',
    timeSlot: '',
    visitType: 'in-person',
  })
  const [errors, setErrors] = useState({})
  const [bookingError, setBookingError] = useState('')
  const [appointmentNo, setAppointmentNo] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { token, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let isCurrent = true

    const loadDoctors = async () => {
      setDoctorsLoading(true)
      setDoctorsError('')

      try {
        const { data } = await api.get('/doctors')

        if (!Array.isArray(data.doctors)) {
          throw new Error('The doctors response is invalid.')
        }

        if (isCurrent) {
          setDoctors(data.doctors)
        }
      } catch {
        if (isCurrent) {
          setDoctorsError('Unable to load doctors. Please try again.')
        }
      } finally {
        if (isCurrent) {
          setDoctorsLoading(false)
        }
      }
    }

    loadDoctors()

    return () => {
      isCurrent = false
    }
  }, [])

  const selectedDoctor = doctors.find((doctor) => doctor._id === form.doctorId)
  const payableFee = selectedDoctor
    ? Math.round(
        selectedDoctor.consultationFee *
          (form.visitType === 'video' ? 0.8 : 1),
      )
    : 0

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setErrors((currentErrors) => ({ ...currentErrors, [name]: '' }))
    setBookingError('')
    setAppointmentNo('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = {}
    const today = getLocalDateValue()

    if (!form.doctorId) {
      nextErrors.doctorId = 'Select a doctor.'
    } else if (!doctors.some((doctor) => doctor._id === form.doctorId)) {
      nextErrors.doctorId = 'Select an available doctor.'
    }
    if (!form.date) {
      nextErrors.date = 'Choose an appointment date.'
    } else if (form.date < today) {
      nextErrors.date = 'Choose today or a future date.'
    }
    if (!form.timeSlot) {
      nextErrors.timeSlot = 'Choose an available time slot.'
    }
    if (!form.visitType) {
      nextErrors.visitType = 'Choose a visit type.'
    }

    setErrors(nextErrors)
    setBookingError('')
    setAppointmentNo('')

    if (Object.keys(nextErrors).length > 0 || isSubmitting) {
      return
    }

    setIsSubmitting(true)

    try {
      const { data } = await api.post(
        '/appointments',
        {
          doctorId: form.doctorId,
          date: form.date,
          timeSlot: form.timeSlot,
          visitType: form.visitType,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      )

      if (!data.appointment?.appointmentNo) {
        throw new Error('The booking response did not include an appointment number.')
      }

      setAppointmentNo(data.appointment.appointmentNo)
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      setBookingError(
        requestError.response?.data?.message ||
          requestError.message ||
          'Unable to book this appointment. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Patient services</p>
          <h1>Book an appointment</h1>
          <p className="lead">
            Choose a specialist and a time that works for you.
          </p>
        </div>
        <span className="heading-icon" aria-hidden="true">
          +
        </span>
      </div>

      <div className="booking-layout">
        <section className="panel booking-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Appointment details</p>
              <h2>Tell us what you need</h2>
            </div>
            <span className="step-indicator">Step 1 of 1</span>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>Doctor</span>
              <select
                name="doctorId"
                onChange={updateField}
                value={form.doctorId}
                disabled={doctorsLoading || doctors.length === 0}
                aria-invalid={Boolean(errors.doctorId)}
                aria-describedby={
                  errors.doctorId ? 'booking-doctor-error' : undefined
                }
              >
                <option value="">
                  {doctorsLoading ? 'Loading doctors...' : 'Select a doctor'}
                </option>
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    {doctor.name} — {doctor.specialty} (₹
                    {doctor.consultationFee})
                  </option>
                ))}
              </select>
              {errors.doctorId && (
                <span className="field-error" id="booking-doctor-error">
                  {errors.doctorId}
                </span>
              )}
            </label>

            <div className="form-row">
              <label className="field">
                <span>Date</span>
                <input
                  min={getLocalDateValue()}
                  name="date"
                  onChange={updateField}
                  type="date"
                  value={form.date}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={
                    errors.date ? 'booking-date-error' : undefined
                  }
                />
                {errors.date && (
                  <span className="field-error" id="booking-date-error">
                    {errors.date}
                  </span>
                )}
              </label>

              <label className="field">
                <span>Time slot</span>
                <select
                  name="timeSlot"
                  onChange={updateField}
                  value={form.timeSlot}
                  aria-invalid={Boolean(errors.timeSlot)}
                  aria-describedby={
                    errors.timeSlot ? 'booking-time-error' : undefined
                  }
                >
                  <option value="">Select a time</option>
                  {TIME_SLOTS.map((timeSlot) => (
                    <option key={timeSlot} value={timeSlot}>
                      {timeSlot}
                    </option>
                  ))}
                </select>
                {errors.timeSlot && (
                  <span className="field-error" id="booking-time-error">
                    {errors.timeSlot}
                  </span>
                )}
              </label>
            </div>

            <fieldset className="visit-type-fieldset">
              <legend>Visit type</legend>
              <label className="choice-card">
                <input
                  checked={form.visitType === 'in-person'}
                  name="visitType"
                  onChange={updateField}
                  type="radio"
                  value="in-person"
                />
                <span>
                  <strong>In-person</strong>
                  <small>Visit the clinic</small>
                </span>
              </label>
              <label className="choice-card">
                <input
                  checked={form.visitType === 'video'}
                  name="visitType"
                  onChange={updateField}
                  type="radio"
                  value="video"
                />
                <span>
                  <strong>Video</strong>
                  <small>Consult from home · 20% off</small>
                </span>
              </label>
              {errors.visitType && (
                <span className="field-error">{errors.visitType}</span>
              )}
            </fieldset>

            <div className="fee-summary" aria-live="polite">
              <div>
                <span className="fee-label">Estimated payable fee</span>
                <small>
                  {selectedDoctor
                    ? `${form.visitType === 'video' ? '80%' : '100%'} of ₹${selectedDoctor.consultationFee}; final fee is confirmed by the server`
                    : 'Select a doctor to see the estimate'}
                </small>
              </div>
              <strong>{selectedDoctor ? `₹${payableFee}` : '—'}</strong>
            </div>

            {doctorsError && (
              <p className="error-banner" role="alert">
                {doctorsError}
              </p>
            )}
            {bookingError && (
              <p className="error-banner" role="alert">
                {bookingError}
              </p>
            )}
            {appointmentNo && (
              <p className="success-message" role="status">
                Appointment booked successfully. Your appointment number is{' '}
                <strong>{appointmentNo}</strong>.
              </p>
            )}

            <button
              className="button button-primary button-full"
              disabled={isSubmitting || doctorsLoading || doctors.length === 0}
              type="submit"
            >
              {isSubmitting ? 'Booking...' : 'Book appointment'}
            </button>
            <p className="form-footnote">
              The clinic server confirms availability and calculates the final
              fee when you submit.
            </p>
          </form>
        </section>

        <aside className="doctor-list-panel">
          <p className="eyebrow">From the clinic directory</p>
          <h2>Available specialists</h2>
          <p className="muted-copy">
            Consultation fees are estimates; the server confirms the final fee
            when an appointment is booked.
          </p>
          {doctorsLoading ? (
            <p className="loading-message" role="status">
              Loading doctors...
            </p>
          ) : doctorsError ? (
            <p className="muted-copy">Doctor information is unavailable.</p>
          ) : doctors.length === 0 ? (
            <p className="muted-copy">No doctors are currently available.</p>
          ) : (
            <ul className="doctor-list">
              {doctors.map((doctor) => (
                <li className="doctor-list-item" key={doctor._id}>
                  <span className="doctor-avatar" aria-hidden="true">
                    {doctor.name
                      .replace(/^Dr\.\s*/i, '')
                      .split(' ')
                      .map((part) => part[0])
                      .join('')}
                  </span>
                  <span className="doctor-list-info">
                    <strong>{doctor.name}</strong>
                    <small>{doctor.specialty}</small>
                  </span>
                  <strong className="doctor-fee">
                    ₹{doctor.consultationFee}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </main>
  )
}

export default BookAppointmentPage
