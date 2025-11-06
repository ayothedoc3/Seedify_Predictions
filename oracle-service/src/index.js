require('dotenv').config();
const express = require('express');
const cron = require('node-cron');
const { ethers } = require('ethers');
const marketMonitor = require('./services/marketMonitor');
const resolutionEngine = require('./services/resolutionEngine');
const { initSupabase } = require('./utils/database');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());

// Initialize database
initSupabase();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'OracleRush Oracle Service' });
});

// Manual resolution endpoint (for testing)
app.post('/resolve/:marketId', async (req, res) => {
  try {
    const { marketId } = req.params;
    console.log(`📝 Manual resolution requested for market ${marketId}`);

    const result = await resolutionEngine.resolveMarket(marketId);

    res.json({
      success: true,
      marketId,
      result
    });
  } catch (error) {
    console.error('❌ Error resolving market:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get resolution status
app.get('/resolutions/:marketId', async (req, res) => {
  try {
    const { marketId } = req.params;
    const resolution = await resolutionEngine.getResolutionStatus(marketId);

    res.json({
      success: true,
      resolution
    });
  } catch (error) {
    console.error('❌ Error getting resolution status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start monitoring markets every minute
// Cron format: every minute
cron.schedule('* * * * *', async () => {
  try {
    console.log('🔍 Checking for markets ready to resolve...');
    await marketMonitor.checkMarkets();
  } catch (error) {
    console.error('❌ Error in market monitor:', error);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 OracleRush Oracle Service running on port ${PORT}`);
  console.log(`📡 Monitoring markets every minute`);
  console.log(`🌐 Network: ${process.env.NETWORK || 'localhost'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});
