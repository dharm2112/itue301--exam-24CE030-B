function DoctorPanel() {
  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Clinical workspace</p>
          <h1>Doctor panel</h1>
          <p className="lead">
            A dedicated place for your clinic appointment workflow.
          </p>
        </div>
        <span className="heading-icon" aria-hidden="true">
          +
        </span>
      </div>

      <section className="panel doctor-panel-placeholder">
        <span className="placeholder-icon" aria-hidden="true">
          ✓
        </span>
        <div>
          <p className="eyebrow">Doctor tools</p>
          <h2>Appointment status updates will appear here</h2>
          <p className="muted-copy">
            This protected, lazy-loaded panel is a frontend placeholder. Its
            appointment data and status actions are not connected yet.
          </p>
        </div>
      </section>
    </main>
  )
}

export default DoctorPanel
