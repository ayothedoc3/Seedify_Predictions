'use client';

import Link from 'next/link';
import { useReadContract } from 'wagmi';
import { ORACLE_MARKET_ADDRESS, ORACLE_MARKET_ABI } from '../lib/contracts';

export default function Home() {
  const { data: marketCount } = useReadContract({
    address: ORACLE_MARKET_ADDRESS,
    abi: ORACLE_MARKET_ABI,
    functionName: 'marketCount',
  });

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="text-center space-y-8 py-12">
        <div className="space-y-4">
          <h1 className="text-6xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-transparent bg-clip-text">
            10-Minute Oracle Resolution
          </h1>
          <p className="text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
            Blazing fast prediction market resolution powered by AI and secured by community disputes
          </p>
        </div>

        <div className="flex justify-center gap-4">
          <Link href="/markets" className="btn-primary text-lg px-8 py-3">
            Explore Markets
          </Link>
          <Link href="/create" className="btn-secondary text-lg px-8 py-3">
            Create Market
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto mt-12">
          <div className="card text-center">
            <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">
              {marketCount ? marketCount.toString() : '0'}
            </div>
            <div className="text-gray-600 dark:text-gray-400 mt-2">Markets Created</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl font-bold text-purple-600 dark:text-purple-400">10min</div>
            <div className="text-gray-600 dark:text-gray-400 mt-2">Avg Resolution Time</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl font-bold text-pink-600 dark:text-pink-400">&lt;2%</div>
            <div className="text-gray-600 dark:text-gray-400 mt-2">Dispute Rate</div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-8">
        <h2 className="text-4xl font-bold text-center">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="card">
            <div className="text-4xl mb-4">🎯</div>
            <h3 className="text-xl font-bold mb-2">1. Create Market</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Ask any yes/no question with a resolution time. Our oracle will resolve it automatically.
            </p>
          </div>
          <div className="card">
            <div className="text-4xl mb-4">🤖</div>
            <h3 className="text-xl font-bold mb-2">2. AI Resolution</h3>
            <p className="text-gray-600 dark:text-gray-400">
              GPT-4 analyzes data sources and determines the outcome within 10 minutes of resolution time.
            </p>
          </div>
          <div className="card">
            <div className="text-4xl mb-4">⚖️</div>
            <h3 className="text-xl font-bold mb-2">3. Dispute if Wrong</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Stake 100 USDC to dispute. Community votes for 30 minutes. Winners split losing stakes.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="card space-y-6">
        <h2 className="text-3xl font-bold text-center">Why OracleRush?</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-start space-x-3">
            <span className="text-2xl">⚡</span>
            <div>
              <h3 className="font-bold">Lightning Fast</h3>
              <p className="text-gray-600 dark:text-gray-400">
                10-minute resolution vs. days or weeks with traditional oracles like UMA
              </p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <span className="text-2xl">🔒</span>
            <div>
              <h3 className="font-bold">Secure & Decentralized</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Community dispute mechanism ensures accuracy through game theory
              </p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <span className="text-2xl">🎮</span>
            <div>
              <h3 className="font-bold">Gamified Voting</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Earn rewards by voting correctly on disputes with animated real-time results
              </p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <span className="text-2xl">💰</span>
            <div>
              <h3 className="font-bold">Low Fees</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Only 2% fee on market resolution vs. complex bonding curves
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center py-12 card bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <h2 className="text-4xl font-bold mb-4">Ready to Experience Fast Oracles?</h2>
        <p className="text-xl mb-8 opacity-90">
          Create your first prediction market in under 60 seconds
        </p>
        <Link href="/create" className="bg-white text-blue-600 hover:bg-gray-100 font-semibold py-3 px-8 rounded-lg text-lg transition-colors duration-200">
          Create Market Now
        </Link>
      </section>
    </div>
  );
}
