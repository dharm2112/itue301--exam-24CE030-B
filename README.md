# MediSlot

MediSlot is a React/Vite and Express/MongoDB clinic appointment application.
Appointment and doctor data are read from MongoDB; the frontend does not contain
sample doctor or appointment records.

## Local setup

Use two terminals from the project root.

### Backend

```powershell
cd backend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `MONGO_URI` to the MongoDB connection string and replace `JWT_SECRET` with a
private random value in `backend/.env`. The backend connects to the `medislot`
database. Do not commit `.env` or share its values.

Install backend dependencies if needed, then start the API:

```powershell
npm install
npm run dev
```

The API listens on port `5000` by default. `GET /` is a health check.

To create a doctor account and directory profile, first set these local
environment values in the backend terminal. The password must be at least
8 characters and no more than 72 UTF-8 bytes:

```powershell
$env:DOCTOR_NAME = "Dr. Example"
$env:DOCTOR_EMAIL = "doctor@example.com"
$env:DOCTOR_PASSWORD = "replace-with-a-private-password"
$env:DOCTOR_SPECIALTY = "Cardiology"
$env:DOCTOR_CONSULTATION_FEE = "500"
npm run create-doctor
```

The provisioning command writes a doctor user and their specialty/fee profile
to MongoDB. Public registration creates patient accounts only.

### Frontend

In a second terminal:

```powershell
cd frontend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```

`frontend/.env` sets `VITE_API_URL`, which defaults to
`http://localhost:5000/api/v1`. Keep its value on the API prefix; page requests
append their resource paths.

## Task 2 API

- `GET /api/v1/doctors` returns active doctor profiles and consultation fees.
- `POST /api/v1/appointments` books a patient appointment using
  `doctorId`, `date`, `timeSlot`, and `visitType`.
- `GET /api/v1/appointments/my` returns appointments for the authenticated
  patient.
- `PATCH /api/v1/appointments/:id/cancel` cancels the authenticated patient's
  booked appointment.

Appointment endpoints require `Authorization: Bearer <JWT>`. The server
calculates the fee and prevents double-booking the same doctor/date/time slot.
The appointment page filters the returned list in the browser without making
additional requests.

## Build and lazy-loading measurement

Build the frontend from `frontend/`:

```powershell
npm run build
```

Measurements are from the production build in this workspace. The earlier
pre-lazy-loading build artifact was not available, so its value is not
estimated.

| Build | Main JS bundle size |
| --- | ---: |
| Before lazy loading | Unavailable — pre-lazy-loading build artifact not available |
| After lazy loading | 338.68 kB (`index-BsRr_3-W.js`) |

The same build emitted `DoctorPanel-BdX9e72a.js` as a separate 1.02 kB chunk.
This confirms the component is split by the production build; it is requested
by the router's lazy import when `/doctor` is opened. No terminal build-output
or browser Network-tab screenshot was captured in this run. The Slow 3G request
behavior therefore remains unverified in a browser.
