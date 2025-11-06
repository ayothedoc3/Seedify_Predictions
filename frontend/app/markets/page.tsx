'use client';

import { useState, useEffect } from 'react';
import { useReadContract } from 'wagmi';
import { ORACLE_MARKET_ADDRESS, ORACLE_MARKET_ABI } from '../../lib/contracts';
import MarketCard from '../../components/MarketCard';

export default function MarketsPage() {
  const [markets, setMarkets] = useState<any[]>([]);

  const { data: marketCount } = useReadContract({
    address: ORACLE_MARKET_ADDRESS,
    abi: ORACLE_MARKET_ABI,
    functionName: 'marketCount',
  });

  useEffect(() => {
    async function fetchMarkets() {
      if (!marketCount) return;

      const count = Number(marketCount);
      const marketPromises = [];

      for (let i = 0; i < count; i++) {
        marketPromises.push(
          fetch(`/api/market/${i}`).catch(() => null)
        );
      }

      // For demo purposes, create dummy data
      const dummyMarkets = Array.from({ length: count }, (_, i) => ({
        id: i,
        question: `Market ${i}: Sample question?`,
        resolutionTime: Math.floor(Date.now() / 1000) + (i * 3600),
        resolved: i % 3 === 0,
        outcome: i % 2 === 0,
        yesPool: BigInt(1000000),
        noPool: BigInt(500000),
      }));

      setMarkets(dummyMarkets);
    }

    fetchMarkets();
  }, [marketCount]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">All Markets</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Browse all prediction markets and their resolution status
        </p>
      </div>

      {markets.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            No markets yet. Be the first to create one!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {markets.map((market) => (
            <MarketCard key={market.id} {...market} />
          ))}
        </div>
      )}
    </div>
  );
}
