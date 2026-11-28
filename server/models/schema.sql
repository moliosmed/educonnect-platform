-- EduConnect relational schema (PostgreSQL, compatible with PGlite)
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'tutor', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id              SERIAL PRIMARY KEY,
  tutor_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL,
  category        TEXT NOT NULL,
  level           TEXT,
  hourly_rate_mad INTEGER NOT NULL CHECK (hourly_rate_mad > 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS services_category_idx ON services (category);

CREATE TABLE IF NOT EXISTS availability (
  id        SERIAL PRIMARY KEY,
  tutor_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date      DATE NOT NULL,
  time_slot TEXT NOT NULL,
  UNIQUE (tutor_id, date, time_slot)
);
CREATE INDEX IF NOT EXISTS availability_tutor_date_idx ON availability (tutor_id, date);

CREATE TABLE IF NOT EXISTS bookings (
  id           SERIAL PRIMARY KEY,
  student_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id   INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  tutor_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date         DATE NOT NULL,
  time_slot    TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  meeting_link TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Database-level guarantee against double-booking a tutor for the same slot.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_no_double_booking
  ON bookings (tutor_id, date, time_slot)
  WHERE status IN ('pending', 'confirmed');

CREATE INDEX IF NOT EXISTS bookings_student_idx ON bookings (student_id);
CREATE INDEX IF NOT EXISTS bookings_tutor_idx   ON bookings (tutor_id);
