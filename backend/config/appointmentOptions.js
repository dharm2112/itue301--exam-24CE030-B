const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
];

const VISIT_TYPES = ["in-person", "video"];

const APPOINTMENT_STATUSES = [
  "booked",
  "checked-in",
  "in-consultation",
  "completed",
  "cancelled",
];

module.exports = { APPOINTMENT_STATUSES, TIME_SLOTS, VISIT_TYPES };
