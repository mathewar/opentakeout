-- OpenTakeout Phase 2 Migration: Crowdsourced Export Telemetry & SLA Drift Detection
-- Safe to apply when enabling NEXT_PUBLIC_ENABLE_USER_REPORTS=true on Supabase / PostgreSQL.

CREATE TABLE IF NOT EXISTS user_export_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_slug TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  request_scope TEXT NOT NULL CHECK (request_scope IN ('full_archive', 'selective_category')),
  user_us_state CHAR(2),
  outcome TEXT NOT NULL CHECK (
    outcome IN (
      'delivered',
      'stalled_over_45d',
      'rejected_state_gate',
      'broken_portal',
      'incomplete_data',
      'confirm_email_missed',
      'link_expired'
    )
  ),
  turnaround_hours NUMERIC(8, 2) CHECK (turnaround_hours >= 0),
  observed_formats TEXT[] NOT NULL DEFAULT '{}',
  satisfaction_rating SMALLINT CHECK (satisfaction_rating BETWEEN 1 AND 5),
  client_zip_manifest_verified BOOLEAN NOT NULL DEFAULT false,
  zip_manifest_summary JSONB,
  notes TEXT CHECK (char_length(notes) <= 1000),
  trust_weight NUMERIC(3, 2) NOT NULL DEFAULT 1.00
);

CREATE INDEX IF NOT EXISTS idx_reports_service_submitted
  ON user_export_reports (service_slug, submitted_at DESC);

-- Enable Row Level Security for public read-only aggregates and controlled anonymous submission
ALTER TABLE user_export_reports ENABLE ROW LEVEL SECURITY;

-- Public read policy (reports are strictly anonymized with zero PII)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'user_export_reports' AND policyname = 'Public read anonymized reports'
  ) THEN
    CREATE POLICY "Public read anonymized reports"
      ON user_export_reports
      FOR SELECT
      USING (true);
  END IF;
END $$;

-- Controlled insert policy (pair with Turnstile / Edge Function rate limiting before enabling in production)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'user_export_reports' AND policyname = 'Public insert anonymized reports'
  ) THEN
    CREATE POLICY "Public insert anonymized reports"
      ON user_export_reports
      FOR INSERT
      WITH CHECK (
        char_length(service_slug) BETWEEN 1 AND 80
        AND (notes IS NULL OR char_length(notes) <= 1000)
      );
  END IF;
END $$;
