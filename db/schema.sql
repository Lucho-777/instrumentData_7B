CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS instruments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_name VARCHAR(120) NOT NULL,
  instrument_name VARCHAR(160) NOT NULL,
  instrument_type VARCHAR(30) NOT NULL CHECK (
    instrument_type IN ('Altímetro', 'Motor', 'Servo', 'GPS', 'Otro')
  ),
  part_number VARCHAR(120) NOT NULL,
  serial_number VARCHAR(120) NOT NULL,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS instruments_created_at_idx
  ON instruments (created_at DESC);
