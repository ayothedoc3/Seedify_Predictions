# ⚡ OracleRush

**10-Minute Oracle Resolution for Prediction Markets**

OracleRush is a blazing-fast prediction market oracle system that resolves markets in under 10 minutes using AI (GPT-4) with a community-driven dispute mechanism for accuracy.

## 🎯 Problem

Traditional prediction market oracles like UMA take days or weeks to resolve markets. This kills user engagement and limits the types of markets that can be created.

## 💡 Solution

- **AI-Powered Resolution**: GPT-4 analyzes data sources and resolves markets within 10 minutes
- **Dispute Mechanism**: 100 USDC stake + 30-minute community voting ensures accuracy
- **Game Theory**: Winners split losing stakes, incentivizing honest participation
- **2% Fee**: Simple fee structure without complex bonding curves

## 🏗️ Architecture

```
oraclerush/
├── contracts/          # Solidity smart contracts (Hardhat)
│   ├── contracts/
│   │   ├── OracleMarket.sol    # Main market contract
│   │   └── MockUSDC.sol        # Test USDC token
│   ├── scripts/deploy.js       # Deployment script
│   └── hardhat.config.js       # Hardhat configuration
│
├── oracle-service/     # Node.js Oracle Backend
│   ├── src/
│   │   ├── index.js                    # Express server
│   │   ├── services/
│   │   │   ├── marketMonitor.js        # Monitors markets
│   │   │   └── resolutionEngine.js     # AI resolution logic
│   │   └── utils/database.js           # Supabase integration
│   └── schema.sql                      # Database schema
│
└── frontend/           # Next.js Frontend
    ├── app/
    │   ├── page.tsx                    # Landing page
    │   ├── markets/page.tsx            # Markets list
    │   ├── markets/[id]/page.tsx       # Market detail + dispute
    │   ├── disputes/page.tsx           # Disputes list
    │   └── create/page.tsx             # Create market
    ├── components/
    │   ├── MarketCard.tsx              # Market card component
    │   └── DisputeVoting.tsx           # Gamified voting UI
    └── lib/
        ├── wagmi.ts                    # Web3 config
        └── contracts.ts                # Contract ABIs
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MetaMask or compatible wallet
- BNB testnet tokens
- OpenAI API key
- (Optional) Supabase account

### 1. Deploy Smart Contracts

```bash
cd contracts

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your private key and RPC URL

# Deploy to BNB testnet
npx hardhat run scripts/deploy.js --network bscTestnet

# Save the deployed contract addresses!
```

### 2. Start Oracle Service

```bash
cd oracle-service

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with:
# - ORACLE_PRIVATE_KEY (wallet that will resolve markets)
# - MARKET_CONTRACT_ADDRESS (from deployment)
# - OPENAI_API_KEY
# - (Optional) SUPABASE_URL and SUPABASE_ANON_KEY

# Create Supabase table (optional)
# Run schema.sql in Supabase SQL editor

# Start service
npm start

# Service will monitor markets every minute and auto-resolve when ready
```

### 3. Start Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with:
# - NEXT_PUBLIC_MARKET_CONTRACT_ADDRESS
# - NEXT_PUBLIC_USDC_CONTRACT_ADDRESS
# - NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID

# Start dev server
npm run dev

# Open http://localhost:3000
```

## 📖 How It Works

### Creating a Market

1. User creates a market with a yes/no question and resolution time
2. Market is stored on-chain with unique ID
3. Users can add liquidity to YES/NO pools (optional for MVP)

### Oracle Resolution

1. **Monitoring**: Oracle service checks every minute for markets past resolution time
2. **Data Fetching**: Fetches relevant data (crypto prices, news, etc.)
3. **AI Analysis**: GPT-4 analyzes data and determines YES/NO outcome with confidence score
4. **On-Chain Resolution**: If confidence > 80%, oracle submits resolution to blockchain
5. **Database Logging**: Resolution data saved to Supabase for transparency

### Dispute Process

1. **Create Dispute**: Within 24h of resolution, stake 100 USDC to dispute
2. **Community Voting**: 30-minute voting period where users stake USDC on their vote
3. **Vote Counting**: Winning side determined by total staked amount
4. **Reward Distribution**: Winners split losing stakes proportionally
5. **Market Update**: If dispute wins, market outcome is updated

## 🎮 Key Features

### Smart Contracts

- **OracleMarket.sol**
  - Create markets with question + resolution time
  - Oracle-only resolution function
  - Dispute creation (100 USDC stake required)
  - Voting mechanism with stake-weighted votes
  - Automatic reward distribution

- **MockUSDC.sol**
  - Testnet USDC with faucet function
  - 1000 USDC per claim (24h cooldown)

### Oracle Service

- **Market Monitor**: Cron job checks markets every minute
- **Resolution Engine**:
  - Fetches price data from CoinGecko
  - Queries GPT-4 for outcome determination
  - Submits to blockchain if confidence high enough
  - Logs all resolutions to database

### Frontend

- **Landing Page**: Hero, stats, how it works
- **Markets List**: Browse all markets with filters
- **Market Detail**: Full market info + dispute interface
- **Dispute Voting**: Gamified voting with real-time animated results
- **Create Market**: Simple form to create new markets

## 🔧 Configuration

### Smart Contracts

Edit `contracts/hardhat.config.js`:
- Add BNB testnet RPC URL
- Configure private key
- Adjust gas settings

### Oracle Service

Key environment variables:
- `OPENAI_API_KEY`: GPT-4 access
- `MIN_CONFIDENCE`: Minimum confidence to resolve (default 80)
- `RPC_URL`: Blockchain RPC endpoint
- `ORACLE_PRIVATE_KEY`: Wallet for submitting transactions

### Frontend

Key environment variables:
- `NEXT_PUBLIC_MARKET_CONTRACT_ADDRESS`: Deployed market contract
- `NEXT_PUBLIC_USDC_CONTRACT_ADDRESS`: Deployed USDC contract
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`: WalletConnect project

## 📊 Database Schema

```sql
CREATE TABLE resolutions (
  id BIGSERIAL PRIMARY KEY,
  market_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  outcome BOOLEAN NOT NULL,
  confidence INTEGER NOT NULL,
  reasoning TEXT NOT NULL,
  data_sources JSONB,
  resolved_onchain BOOLEAN DEFAULT false,
  tx_hash TEXT,
  resolved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 🚢 Deployment

### Production Checklist

1. **Smart Contracts**
   - [ ] Deploy to mainnet
   - [ ] Verify contracts on BscScan
   - [ ] Transfer ownership to multisig

2. **Oracle Service**
   - [ ] Deploy to Railway/Render/AWS
   - [ ] Set up monitoring and alerts
   - [ ] Configure high-availability

3. **Frontend**
   - [ ] Deploy to Vercel
   - [ ] Configure custom domain
   - [ ] Add analytics

4. **Security**
   - [ ] Audit smart contracts
   - [ ] Implement rate limiting on oracle
   - [ ] Set up proper key management

## 🎬 Demo Video Script

1. **Problem** (30s): Show Polymarket's slow UMA resolution
2. **Solution** (30s): Introduce OracleRush's 10-minute resolution
3. **Live Demo** (2min):
   - Create market: "Will BTC hit $100k by Dec 31?"
   - Watch auto-resolution happen
   - Submit dispute
   - Community votes with animated UI
   - Dispute resolves, winners get rewards
4. **Business Model** (30s): 2% fees, white-label API opportunities
5. **Tech Stack** (30s): AI + Blockchain + Game Theory

## 🔒 Security Considerations

- Oracle private key must be secured (use hardware wallet in production)
- GPT-4 API key should be rotated regularly
- Implement rate limiting to prevent spam
- Monitor for unusual voting patterns
- Consider implementing slashing for malicious voters

## 📈 Future Enhancements

- [ ] Multi-oracle consensus for high-value markets
- [ ] Reputation system for voters
- [ ] Market maker integration
- [ ] Mobile app
- [ ] Governance token
- [ ] Cross-chain deployment
- [ ] Advanced data sources (Twitter API, custom scrapers)
- [ ] Market categories and discovery
- [ ] Social features (comments, sharing)

## 🤝 Contributing

This is an MVP build. Contributions welcome!

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Hardhat for Solidity development
- Wagmi & RainbowKit for Web3 integration
- BNB Chain for testnet infrastructure

## 📞 Support

- GitHub Issues: Report bugs and request features
- Twitter: [@OracleRush](https://twitter.com/oraclerush) (example)

---

**Built with ❤️ for the prediction markets of the future**
