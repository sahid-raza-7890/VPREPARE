-- STATUS ENUMS
DO $$ BEGIN
  CREATE TYPE job_status AS ENUM ('pending', 'running', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- JOB TABLE
CREATE TABLE IF NOT EXISTS generation_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  unit_id UUID REFERENCES units(id) ON DELETE CASCADE,
  status job_status DEFAULT 'pending',
  attempts INT DEFAULT 0,
  last_error TEXT,
  next_retry_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES & CONSTRAINTS
CREATE INDEX IF NOT EXISTS idx_jobs_status ON generation_jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_course ON generation_jobs(course_id);
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_job 
ON generation_jobs (unit_id) 
WHERE status IN ('pending', 'running');

-- TIMESTAMP TRIGGER
CREATE OR REPLACE FUNCTION update_timestamp() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_jobs_timestamp ON generation_jobs;
CREATE TRIGGER update_jobs_timestamp
BEFORE UPDATE ON generation_jobs FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- AI CACHE
CREATE TABLE IF NOT EXISTS ai_cache (
  hash TEXT PRIMARY KEY,
  provider TEXT,
  response TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ATOMIC JOB PICKING
CREATE OR REPLACE FUNCTION claim_next_job()
RETURNS SETOF generation_jobs AS $$
BEGIN
  RETURN QUERY
  UPDATE generation_jobs
  SET status = 'running'
  WHERE id = (
    SELECT id FROM generation_jobs
    WHERE status = 'pending'
    AND next_retry_at <= NOW()
    ORDER BY created_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *;
END;
$$ LANGUAGE plpgsql;
