'use client';

import { use, useState } from 'react';
import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { ORACLE_MARKET_ADDRESS, ORACLE_MARKET_ABI, MOCK_USDC_ADDRESS, MOCK_USDC_ABI } from '../../../lib/contracts';
import DisputeVoting from '../../../components/DisputeVoting';

export default function MarketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const marketId = parseInt(resolvedParams.id);
  const [disputeOutcome, setDisputeOutcome] = useState(true);

  // Fetch market data
  const { data: market, refetch } = useReadContract({
    address: ORACLE_MARKET_ADDRESS,
    abi: ORACLE_MARKET_ABI,
    functionName: 'getMarket',
    args: [BigInt(marketId)],
  });

  // Check if there's a dispute
  const { data: disputeId } = useReadContract({
    address: ORACLE_MARKET_ADDRESS,
    abi: ORACLE_MARKET_ABI,
    functionName: 'marketToDispute',
    args: [BigInt(marketId)],
  });

  const { writeContract, data: hash } = useWriteContract();
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({ hash });

  if (!market) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const [id, question, resolutionTime, yesPool, noPool, resolved, outcome, resolvedAt, creator] = market;
  const resolutionDate = new Date(Number(resolutionTime) * 1000);
  const resolvedAtDate = resolvedAt ? new Date(Number(resolvedAt) * 1000) : null;
  const canDispute = resolved && resolvedAtDate && (Date.now() - resolvedAtDate.getTime()) < 24 * 60 * 60 * 1000;

  const handleCreateDispute = async () => {
    try {
      // First approve USDC
      writeContract({
        address: MOCK_USDC_ADDRESS,
        abi: MOCK_USDC_ABI,
        functionName: 'approve',
        args: [ORACLE_MARKET_ADDRESS, BigInt(100 * 1e6)],
      });

      // Then create dispute (in production, wait for approval first)
      setTimeout(() => {
        writeContract({
          address: ORACLE_MARKET_ADDRESS,
          abi: ORACLE_MARKET_ABI,
          functionName: 'createDispute',
          args: [BigInt(marketId), disputeOutcome],
        });
      }, 2000);
    } catch (error) {
      console.error('Error creating dispute:', error);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Market Header */}
      <div className="card">
        <div className="flex justify-between items-start mb-6">
          <h1 className="text-3xl font-bold flex-1">{question}</h1>
          {resolved && (
            <span
              className={`ml-4 px-4 py-2 rounded-full text-lg font-semibold ${
                outcome
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
              }`}
            >
              {outcome ? 'YES ✓' : 'NO ✗'}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Resolution Time</div>
            <div className="text-lg font-semibold">{resolutionDate.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Status</div>
            <div className="text-lg font-semibold">
              {resolved ? '✅ Resolved' : '⏳ Active'}
            </div>
          </div>
        </div>

        {/* Pools */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">YES Pool</div>
            <div className="text-2xl font-bold text-green-700 dark:text-green-400">
              {(Number(yesPool) / 1e6).toFixed(2)} USDC
            </div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
            <div className="text-sm text-gray-600 dark:text-gray-400">NO Pool</div>
            <div className="text-2xl font-bold text-red-700 dark:text-red-400">
              {(Number(noPool) / 1e6).toFixed(2)} USDC
            </div>
          </div>
        </div>
      </div>

      {/* Dispute Section */}
      {resolved && canDispute && Number(disputeId) === 0 && (
        <div className="card bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-300 dark:border-yellow-700">
          <h2 className="text-2xl font-bold mb-4">🚨 Dispute this Resolution</h2>
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            Think this resolution is incorrect? Stake 100 USDC to dispute it. The community will vote for 30 minutes.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Proposed Outcome</label>
              <div className="flex gap-4">
                <button
                  onClick={() => setDisputeOutcome(true)}
                  className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                    disputeOutcome
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  YES
                </button>
                <button
                  onClick={() => setDisputeOutcome(false)}
                  className={`flex-1 py-3 rounded-lg font-semibold transition-all ${
                    !disputeOutcome
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  NO
                </button>
              </div>
            </div>

            <button
              onClick={handleCreateDispute}
              disabled={isConfirming}
              className="w-full btn-primary py-3 text-lg"
            >
              {isConfirming ? 'Creating Dispute...' : 'Create Dispute (100 USDC)'}
            </button>
          </div>
        </div>
      )}

      {/* Active Dispute Voting */}
      {Number(disputeId) > 0 && <DisputeVoting disputeId={Number(disputeId)} marketId={marketId} />}

      {/* Market Info */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Market Information</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Market ID</span>
            <span className="font-mono">{id.toString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Creator</span>
            <span className="font-mono text-xs">{creator}</span>
          </div>
          {resolvedAt && (
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Resolved At</span>
              <span>{new Date(Number(resolvedAt) * 1000).toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
