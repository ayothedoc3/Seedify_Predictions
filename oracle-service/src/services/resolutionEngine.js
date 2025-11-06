const { ethers } = require('ethers');
const OpenAI = require('openai');
const axios = require('axios');
const { saveResolution, getResolution } = require('../utils/database');

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Contract ABI for resolution
const MARKET_CONTRACT_ABI = [
  "function resolveMarket(uint256 marketId, bool outcome)"
];

let provider;
let wallet;
let marketContract;

function initializeWallet() {
  if (!wallet) {
    const rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
    provider = new ethers.JsonRpcProvider(rpcUrl);

    const privateKey = process.env.ORACLE_PRIVATE_KEY;
    if (!privateKey) {
      throw new Error('ORACLE_PRIVATE_KEY not configured');
    }

    wallet = new ethers.Wallet(privateKey, provider);

    const contractAddress = process.env.MARKET_CONTRACT_ADDRESS;
    if (!contractAddress) {
      throw new Error('MARKET_CONTRACT_ADDRESS not configured');
    }

    marketContract = new ethers.Contract(
      contractAddress,
      MARKET_CONTRACT_ABI,
      wallet
    );
  }
  return { wallet, marketContract };
}

/**
 * Fetch relevant data based on question type
 */
async function fetchRelevantData(question) {
  const lowerQuestion = question.toLowerCase();
  const data = {};

  try {
    // Check if it's a price-related question
    if (lowerQuestion.includes('btc') || lowerQuestion.includes('bitcoin')) {
      data.bitcoinPrice = await fetchBitcoinPrice();
    }

    if (lowerQuestion.includes('eth') || lowerQuestion.includes('ethereum')) {
      data.ethereumPrice = await fetchEthereumPrice();
    }

    if (lowerQuestion.includes('bnb')) {
      data.bnbPrice = await fetchBNBPrice();
    }

    // For other questions, we can add news or Twitter data
    // For MVP, we'll rely more on GPT-4's knowledge and simple data fetching

    data.currentTime = new Date().toISOString();
    data.fetchedAt = Date.now();

  } catch (error) {
    console.error('⚠️ Error fetching data:', error.message);
  }

  return data;
}

/**
 * Fetch Bitcoin price from CoinGecko
 */
async function fetchBitcoinPrice() {
  try {
    const response = await axios.get(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
      { timeout: 5000 }
    );
    return response.data.bitcoin.usd;
  } catch (error) {
    console.error('❌ Error fetching Bitcoin price:', error.message);
    return null;
  }
}

/**
 * Fetch Ethereum price from CoinGecko
 */
async function fetchEthereumPrice() {
  try {
    const response = await axios.get(
      'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd',
      { timeout: 5000 }
    );
    return response.data.ethereum.usd;
  } catch (error) {
    console.error('❌ Error fetching Ethereum price:', error.message);
    return null;
  }
}

/**
 * Fetch BNB price from CoinGecko
 */
async function fetchBNBPrice() {
  try {
    const response = await axios.get(
      'https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd',
      { timeout: 5000 }
    );
    return response.data.binancecoin.usd;
  } catch (error) {
    console.error('❌ Error fetching BNB price:', error.message);
    return null;
  }
}

/**
 * Use GPT-4 to determine market outcome
 */
async function determineOutcome(question, data) {
  try {
    const prompt = `You are an oracle for a prediction market. You need to determine if the answer to the following question is YES (true) or NO (false).

Question: "${question}"

Available data:
${JSON.stringify(data, null, 2)}

Based on the question and the available data, determine the outcome. You must respond with ONLY valid JSON in this exact format:
{
  "outcome": true or false,
  "confidence": number between 0-100,
  "reasoning": "brief explanation of your decision"
}

Important:
- outcome: true means YES, false means NO
- confidence: how confident you are (0-100)
- reasoning: explain why you chose this outcome

Respond with ONLY the JSON object, no other text.`;

    console.log('🤖 Querying GPT-4 for resolution...');

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a precise oracle that determines YES/NO outcomes for prediction markets. Always respond with valid JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 500
    });

    const content = response.choices[0].message.content.trim();
    console.log('📝 GPT-4 response:', content);

    // Parse JSON response
    const result = JSON.parse(content);

    // Validate response structure
    if (
      typeof result.outcome !== 'boolean' ||
      typeof result.confidence !== 'number' ||
      !result.reasoning
    ) {
      throw new Error('Invalid response format from GPT-4');
    }

    return result;
  } catch (error) {
    console.error('❌ Error with GPT-4:', error.message);
    throw error;
  }
}

/**
 * Resolve a market
 */
async function resolveMarket(marketId, question) {
  try {
    console.log(`\n🎯 Resolving market ${marketId}: "${question}"`);

    // 1. Fetch relevant data
    console.log('📊 Fetching relevant data...');
    const data = await fetchRelevantData(question);

    // 2. Determine outcome using GPT-4
    const result = await determineOutcome(question, data);

    console.log(`💡 Outcome: ${result.outcome ? 'YES' : 'NO'}`);
    console.log(`📈 Confidence: ${result.confidence}%`);
    console.log(`💭 Reasoning: ${result.reasoning}`);

    // 3. Only resolve if confidence is high enough
    const MIN_CONFIDENCE = parseInt(process.env.MIN_CONFIDENCE || '80');

    if (result.confidence < MIN_CONFIDENCE) {
      console.log(`⚠️ Confidence too low (${result.confidence}% < ${MIN_CONFIDENCE}%). Not resolving.`);

      // Save to database without resolving on-chain
      await saveResolution({
        market_id: marketId,
        question,
        outcome: result.outcome,
        confidence: result.confidence,
        reasoning: result.reasoning,
        data_sources: data,
        resolved_onchain: false
      });

      return {
        resolved: false,
        reason: 'Confidence too low',
        confidence: result.confidence,
        minConfidence: MIN_CONFIDENCE
      };
    }

    // 4. Submit to blockchain
    console.log('⛓️ Submitting resolution to blockchain...');

    const { marketContract } = initializeWallet();

    const tx = await marketContract.resolveMarket(marketId, result.outcome);
    console.log('📝 Transaction sent:', tx.hash);

    const receipt = await tx.wait();
    console.log('✅ Transaction confirmed in block:', receipt.blockNumber);

    // 5. Save to database
    await saveResolution({
      market_id: marketId,
      question,
      outcome: result.outcome,
      confidence: result.confidence,
      reasoning: result.reasoning,
      data_sources: data,
      resolved_onchain: true,
      tx_hash: tx.hash
    });

    console.log(`🎉 Market ${marketId} successfully resolved!\n`);

    return {
      resolved: true,
      outcome: result.outcome,
      confidence: result.confidence,
      reasoning: result.reasoning,
      txHash: tx.hash
    };
  } catch (error) {
    console.error(`❌ Error resolving market ${marketId}:`, error);
    throw error;
  }
}

/**
 * Get resolution status for a market
 */
async function getResolutionStatus(marketId) {
  return await getResolution(marketId);
}

module.exports = {
  resolveMarket,
  getResolutionStatus,
  fetchRelevantData,
  determineOutcome
};
