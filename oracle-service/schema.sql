-- OracleRush Supabase Database Schema

-- Create resolutions table
CREATE TABLE IF NOT EXISTS resolutions (
  id BIGSERIAL PRIMARY KEY,
  market_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  outcome BOOLEAN NOT NULL,
  confidence INTEGER NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  reasoning TEXT NOT NULL,
  data_sources JSONB,
  resolved_onchain BOOLEAN DEFAULT false,
  tx_hash TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on market_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_resolutions_market_id ON resolutions(market_id);

-- Create index on resolved_at for time-based queries
CREATE INDEX IF NOT EXISTS idx_resolutions_resolved_at ON resolutions(resolved_at DESC);

-- Create index on resolved_onchain for filtering
CREATE INDEX IF NOT EXISTS idx_resolutions_onchain ON resolutions(resolved_onchain);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_resolutions_updated_at
    BEFORE UPDATE ON resolutions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE resolutions ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public read access
CREATE POLICY "Allow public read access"
    ON resolutions
    FOR SELECT
    USING (true);

-- Create policy to allow authenticated inserts
-- (You'll need to adjust this based on your auth setup)
CREATE POLICY "Allow service inserts"
    ON resolutions
    FOR INSERT
    WITH CHECK (true);

-- Sample queries for testing:

-- Get all resolutions
-- SELECT * FROM resolutions ORDER BY resolved_at DESC;

-- Get resolutions for a specific market
-- SELECT * FROM resolutions WHERE market_id = 1 ORDER BY resolved_at DESC;

-- Get only on-chain resolutions
-- SELECT * FROM resolutions WHERE resolved_onchain = true;

-- Get resolutions with high confidence
-- SELECT * FROM resolutions WHERE confidence >= 90;
