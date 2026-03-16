CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL,
  secret TEXT NOT NULL,
  event_types TEXT[] NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE delivery_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id),
  endpoint_id UUID NOT NULL REFERENCES endpoints(id),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'success', 'failed', 'dead')),
  attempt_number INTEGER NOT NULL DEFAULT 1,
  next_retry_at TIMESTAMPTZ,
  response_code INTEGER,
  response_body TEXT,
  attempted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for the worker poll query: find pending/failed attempts that are due
CREATE INDEX idx_delivery_attempts_poll
  ON delivery_attempts (endpoint_id, next_retry_at)
  WHERE status = 'pending';

-- Index for audit log queries
CREATE INDEX idx_delivery_attempts_event_id ON delivery_attempts (event_id);
CREATE INDEX idx_delivery_attempts_endpoint_id ON delivery_attempts (endpoint_id);
