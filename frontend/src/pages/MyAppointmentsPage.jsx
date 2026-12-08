import { useState } from 'react'
import AppointmentCard from '../components/AppointmentCard.jsx'

const SAMPLE_APPOINTMENTS = [
  {
    appointmentNo: 'MS-2401',
    doctorName: 'Dr. Aanya Mehta',
    date: '2026-12-10',
    timeSlot: '09:30',
    visitType: 'in-person',
    status: 'booked',
    fee: 500,
  },
  {
    appointmentNo: 'MS-2402',
    doctorName: 'Dr. Rohan Shah',
    date: '2026-12-12',
    timeSlot: '10:00',
    visitType: 'video',
    status: 'checked-in',
    fee: 320,
  },
  {
    appointmentNo: 'MS-2396',
    doctorName: 'Dr. Mira Patel',
    date: '2026-12-03',
    timeSlot: '11:00',
    visitType: 'in-person',
    status: 'in-consultation',
    fee: 600,
  },
  {
    appointmentNo: 'MS-2388',
    doctorName: 'Dr. Aanya Mehta',
    date: '2026-11-25',
    timeSlot: '12:00',
    visitType: 'video',
    status: 'completed',
    fee: 400,
  },
  {
    appointmentNo: 'MS-2381',
    doctorName: 'Dr. Rohan Shah',
    date: '2026-11-20',
    timeSlot: '09:00',
    visitType: 'in-person',
    status: 'cancelled',
    fee: 400,
  },
]

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState(SAMPLE_APPOINTMENTS)

  const handleCancel = (appointmentNo) => {
    setAppointments((currentAppointments) =>
      currentAppointments.map((appointment) =>
        appointment.appointmentNo === appointmentNo
          ? { ...appointment, status: 'cancelled' }
          : appointment,
      ),
    )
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
          {appointments.length} <small>demo visits</small>
        </span>
      </div>

      {appointments.length === 0 ? (
        <section className="empty-state panel">
          <span className="empty-state-icon" aria-hidden="true">
            +
          </span>
          <h2>No appointments yet</h2>
          <p>Book a visit with one of our specialists to see it here.</p>
        </section>
      ) : (
        <section className="appointment-grid" aria-label="Appointment list">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment.appointmentNo}
              {...appointment}
              onCancel={handleCancel}
            />
          ))}
        </section>
      )}

      <p className="demo-data-note">
        These sample appointments are stored only in this page&apos;s local
        React state. Changes reset when the page reloads.
      </p>
    </main>
  )
}

export default MyAppointmentsPage
