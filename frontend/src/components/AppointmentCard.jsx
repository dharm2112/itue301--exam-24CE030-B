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

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusClass = statusColorMap[status] ?? 'status--unknown'

  return (
    <article className="appointment-card">
      <div className="appointment-card-heading">
        <div>
          <p className="eyebrow">Appointment number</p>
          <h3>{appointmentNo}</h3>
        </div>
        <span className={`status-badge ${statusClass}`}>{status}</span>
      </div>

      <dl className="appointment-details">
        <div>
          <dt>Doctor</dt>
          <dd>{doctorName}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit type</dt>
          <dd className="visit-type">
            {visitType}
            {visitType === 'video' && <span className="video-label">VIDEO</span>}
          </dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>₹{fee}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <button
          className="button button-danger button-small"
          onClick={() => onCancel(appointmentNo)}
          type="button"
        >
          Cancel
        </button>
      )}
    </article>
  )
}

export default AppointmentCard
