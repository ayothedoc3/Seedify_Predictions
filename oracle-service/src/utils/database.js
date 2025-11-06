const { createClient } = require('@supabase/supabase-js');

let supabase;

/**
 * Initialize Supabase client
 */
function initSupabase() {
  if (!supabase) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.warn('⚠️ Supabase credentials not configured. Database features disabled.');
      return null;
    }

    supabase = createClient(supabaseUrl, supabaseKey);
    console.log('✅ Supabase client initialized');
  }

  return supabase;
}

/**
 * Save a resolution to the database
 */
async function saveResolution(resolution) {
  const client = initSupabase();

  if (!client) {
    console.warn('⚠️ Skipping database save - Supabase not configured');
    return null;
  }

  try {
    const { data, error } = await client
      .from('resolutions')
      .insert({
        market_id: resolution.market_id,
        question: resolution.question,
        outcome: resolution.outcome,
        confidence: resolution.confidence,
        reasoning: resolution.reasoning,
        data_sources: resolution.data_sources,
        resolved_onchain: resolution.resolved_onchain || false,
        tx_hash: resolution.tx_hash || null,
        resolved_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('❌ Error saving resolution:', error);
      return null;
    }

    console.log('💾 Resolution saved to database');
    return data;
  } catch (error) {
    console.error('❌ Database error:', error);
    return null;
  }
}

/**
 * Get a resolution from the database
 */
async function getResolution(marketId) {
  const client = initSupabase();

  if (!client) {
    return null;
  }

  try {
    const { data, error } = await client
      .from('resolutions')
      .select('*')
      .eq('market_id', marketId)
      .order('resolved_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows found
        return null;
      }
      console.error('❌ Error fetching resolution:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('❌ Database error:', error);
    return null;
  }
}

/**
 * Get all resolutions
 */
async function getAllResolutions() {
  const client = initSupabase();

  if (!client) {
    return [];
  }

  try {
    const { data, error } = await client
      .from('resolutions')
      .select('*')
      .order('resolved_at', { ascending: false });

    if (error) {
      console.error('❌ Error fetching resolutions:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('❌ Database error:', error);
    return [];
  }
}

module.exports = {
  initSupabase,
  saveResolution,
  getResolution,
  getAllResolutions
};
