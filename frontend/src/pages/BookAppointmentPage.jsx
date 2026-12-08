import { useState } from 'react'

const DEMO_DOCTORS = [
  {
    id: 'dr-mehta',
    name: 'Dr. Aanya Mehta',
    specialty: 'Cardiology',
    consultationFee: 500,
  },
  {
    id: 'dr-shah',
    name: 'Dr. Rohan Shah',
    specialty: 'Dermatology',
    consultationFee: 400,
  },
  {
    id: 'dr-patel',
    name: 'Dr. Mira Patel',
    specialty: 'Paediatrics',
    consultationFee: 600,
  },
]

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
  const [form, setForm] = useState({
    doctorId: '',
    date: '',
    timeSlot: '',
    visitType: 'in-person',
  })
  const [errors, setErrors] = useState({})
  const [bookingMessage, setBookingMessage] = useState('')

  const selectedDoctor = DEMO_DOCTORS.find(
    (doctor) => doctor.id === form.doctorId,
  )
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
    setBookingMessage('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const nextErrors = {}
    const today = getLocalDateValue()

    if (!form.doctorId) {
      nextErrors.doctorId = 'Select a doctor.'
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

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setBookingMessage(
      `Demo booking prepared with ${selectedDoctor.name} for ${form.date} at ${form.timeSlot}. Payable fee: ₹${payableFee}. It has not been sent to a server.`,
    )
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
                aria-invalid={Boolean(errors.doctorId)}
                aria-describedby={
                  errors.doctorId ? 'booking-doctor-error' : undefined
                }
              >
                <option value="">Select a doctor</option>
                {DEMO_DOCTORS.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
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
                <span className="fee-label">Payable fee</span>
                <small>
                  {selectedDoctor
                    ? `${form.visitType === 'video' ? '80%' : '100%'} of ₹${selectedDoctor.consultationFee}`
                    : 'Select a doctor to see the fee'}
                </small>
              </div>
              <strong>{selectedDoctor ? `₹${payableFee}` : '—'}</strong>
            </div>

            {bookingMessage && (
              <p className="success-message" role="status">
                {bookingMessage}
              </p>
            )}

            <button className="button button-primary button-full" type="submit">
              Review demo booking
            </button>
            <p className="form-footnote">
              This is a frontend demonstration. No appointment is saved or sent
              to the clinic yet.
            </p>
          </form>
        </section>

        <aside className="doctor-list-panel">
          <p className="eyebrow">Temporary sample data</p>
          <h2>Available specialists</h2>
          <p className="muted-copy">
            These example doctors and fees will later come from the doctors API.
          </p>
          <ul className="doctor-list">
            {DEMO_DOCTORS.map((doctor) => (
              <li className="doctor-list-item" key={doctor.id}>
                <span className="doctor-avatar" aria-hidden="true">
                  {doctor.name
                    .replace('Dr. ', '')
                    .split(' ')
                    .map((part) => part[0])
                    .join('')}
                </span>
                <span className="doctor-list-info">
                  <strong>{doctor.name}</strong>
                  <small>{doctor.specialty}</small>
                </span>
                <strong className="doctor-fee">₹{doctor.consultationFee}</strong>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  )
}

export default BookAppointmentPage
