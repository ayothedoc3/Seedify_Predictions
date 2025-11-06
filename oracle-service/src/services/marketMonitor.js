const { ethers } = require('ethers');
const resolutionEngine = require('./resolutionEngine');

// Contract ABI (add only the functions we need)
const MARKET_CONTRACT_ABI = [
  "function marketCount() view returns (uint256)",
  "function markets(uint256) view returns (uint256 id, string question, uint256 resolutionTime, uint256 yesPool, uint256 noPool, bool resolved, bool outcome, uint256 resolvedAt, address creator)",
  "function getMarket(uint256) view returns (uint256 id, string question, uint256 resolutionTime, uint256 yesPool, uint256 noPool, bool resolved, bool outcome, uint256 resolvedAt, address creator)"
];

let provider;
let marketContract;
let processedMarkets = new Set();

function initializeProvider() {
  if (!provider) {
    const rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
    provider = new ethers.JsonRpcProvider(rpcUrl);

    const contractAddress = process.env.MARKET_CONTRACT_ADDRESS;
    if (contractAddress) {
      marketContract = new ethers.Contract(
        contractAddress,
        MARKET_CONTRACT_ABI,
        provider
      );
    } else {
      console.warn('⚠️ MARKET_CONTRACT_ADDRESS not set. Market monitoring disabled.');
    }
  }
  return { provider, marketContract };
}

/**
 * Check all markets and resolve those that are ready
 */
async function checkMarkets() {
  try {
    const { marketContract } = initializeProvider();

    if (!marketContract) {
      console.log('⚠️ Market contract not configured');
      return;
    }

    const marketCount = await marketContract.marketCount();
    console.log(`📊 Total markets: ${marketCount}`);

    const currentTime = Math.floor(Date.now() / 1000);
    let resolvedCount = 0;

    for (let i = 0; i < marketCount; i++) {
      try {
        const market = await marketContract.getMarket(i);

        // Market data structure from contract
        const marketData = {
          id: Number(market[0]),
          question: market[1],
          resolutionTime: Number(market[2]),
          yesPool: market[3],
          noPool: market[4],
          resolved: market[5],
          outcome: market[6],
          resolvedAt: Number(market[7]),
          creator: market[8]
        };

        // Check if market is ready to resolve
        if (
          !marketData.resolved &&
          currentTime >= marketData.resolutionTime &&
          !processedMarkets.has(marketData.id)
        ) {
          console.log(`⏰ Market ${marketData.id} ready to resolve: "${marketData.question}"`);

          // Mark as being processed
          processedMarkets.add(marketData.id);

          // Trigger resolution
          await resolutionEngine.resolveMarket(marketData.id, marketData.question);

          resolvedCount++;
        }
      } catch (error) {
        console.error(`❌ Error checking market ${i}:`, error.message);
      }
    }

    if (resolvedCount > 0) {
      console.log(`✅ Triggered resolution for ${resolvedCount} market(s)`);
    }
  } catch (error) {
    console.error('❌ Error in checkMarkets:', error);
  }
}

/**
 * Get market details
 */
async function getMarketDetails(marketId) {
  const { marketContract } = initializeProvider();

  if (!marketContract) {
    throw new Error('Market contract not configured');
  }

  const market = await marketContract.getMarket(marketId);

  return {
    id: Number(market[0]),
    question: market[1],
    resolutionTime: Number(market[2]),
    yesPool: market[3],
    noPool: market[4],
    resolved: market[5],
    outcome: market[6],
    resolvedAt: Number(market[7]),
    creator: market[8]
  };
}

module.exports = {
  checkMarkets,
  getMarketDetails
};
