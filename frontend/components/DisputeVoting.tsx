'use client';

import { useState, useEffect } from 'react';
import { useReadContract, useWriteContract, useAccount } from 'wagmi';
import { ORACLE_MARKET_ADDRESS, ORACLE_MARKET_ABI, MOCK_USDC_ADDRESS, MOCK_USDC_ABI } from '../lib/contracts';

interface DisputeVotingProps {
  disputeId: number;
  marketId: number;
}

export default function DisputeVoting({ disputeId, marketId }: DisputeVotingProps) {
  const { address } = useAccount();
  const [voteChoice, setVoteChoice] = useState(true);
  const [stakeAmount, setStakeAmount] = useState('10');
  const [timeRemaining, setTimeRemaining] = useState(0);

  // Fetch dispute data
  const { data: dispute, refetch } = useReadContract({
    address: ORACLE_MARKET_ADDRESS,
    abi: ORACLE_MARKET_ABI,
    functionName: 'getDispute',
    args: [BigInt(disputeId)],
  });

  // Check if user has voted
  const { data: hasVoted } = useReadContract({
    address: ORACLE_MARKET_ADDRESS,
    abi: ORACLE_MARKET_ABI,
    functionName: 'hasVoted',
    args: [BigInt(disputeId), address as `0x${string}`],
  });

  const { writeContract } = useWriteContract();

  useEffect(() => {
    if (!dispute) return;

    const [, , , , , votingEndsAt] = dispute;
    const endTime = Number(votingEndsAt) * 1000;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
      setTimeRemaining(remaining);

      if (remaining === 0) {
        clearInterval(interval);
        refetch();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [dispute, refetch]);

  if (!dispute) {
    return (
      <div className="card">
        <p>Loading dispute...</p>
      </div>
    );
  }

  const [id, mId, disputer, proposedOutcome, createdAt, votingEndsAt, resolved, finalOutcome, yesVotes, noVotes] = dispute;

  const totalVotes = Number(yesVotes) + Number(noVotes);
  const yesPercentage = totalVotes > 0 ? (Number(yesVotes) / totalVotes) * 100 : 50;
  const noPercentage = totalVotes > 0 ? (Number(noVotes) / totalVotes) * 100 : 50;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVote = async () => {
    try {
      const amount = BigInt(parseFloat(stakeAmount) * 1e6);

      // Approve USDC
      writeContract({
        address: MOCK_USDC_ADDRESS,
        abi: MOCK_USDC_ABI,
        functionName: 'approve',
        args: [ORACLE_MARKET_ADDRESS, amount],
      });

      // Vote (in production, wait for approval)
      setTimeout(() => {
        writeContract({
          address: ORACLE_MARKET_ADDRESS,
          abi: ORACLE_MARKET_ABI,
          functionName: 'voteOnDispute',
          args: [BigInt(disputeId), voteChoice, amount],
        });
      }, 2000);
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleResolve = async () => {
    writeContract({
      address: ORACLE_MARKET_ADDRESS,
      abi: ORACLE_MARKET_ABI,
      functionName: 'resolveDispute',
      args: [BigInt(disputeId)],
    });
  };

  return (
    <div className="card bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border-2 border-purple-300 dark:border-purple-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">⚖️ Active Dispute</h2>
        {!resolved && timeRemaining > 0 ? (
          <div className="text-right">
            <div className="text-sm text-gray-600 dark:text-gray-400">Voting ends in</div>
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 font-mono">
              {formatTime(timeRemaining)}
            </div>
          </div>
        ) : resolved ? (
          <span className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded-full font-semibold">
            Resolved
          </span>
        ) : (
          <button onClick={handleResolve} className="btn-primary">
            Resolve Dispute
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-6">
        <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          Proposed outcome: {proposedOutcome ? 'YES' : 'NO'}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-500 font-mono">
          Disputed by: {disputer}
        </div>
      </div>

      {/* Vote Visualization with Animation */}
      <div className="space-y-4 mb-6">
        <div className="relative">
          <div className="flex items-center justify-between mb-2">
            <span className="text-lg font-semibold text-green-700 dark:text-green-400">
              FOR Proposed Outcome
            </span>
            <span className="text-2xl font-bold text-green-700 dark:text-green-400">
              {yesPercentage.toFixed(1)}%
            </span>
          </div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-500 ease-out animate-vote-in flex items-center justify-end pr-3"
              style={{ width: `${yesPercentage}%` }}
            >
              <span className="text-white font-semibold text-sm">
                {(Number(yesVotes) / 1e6).toFixed(2)} USDC
              </span>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="flex items-center justify-between mb-2">
            <span className="text-lg font-semibold text-red-700 dark:text-red-400">
              AGAINST Proposed Outcome
            </span>
            <span className="text-2xl font-bold text-red-700 dark:text-red-400">
              {noPercentage.toFixed(1)}%
            </span>
          </div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-500 to-red-600 transition-all duration-500 ease-out animate-vote-in flex items-center justify-end pr-3"
              style={{ width: `${noPercentage}%` }}
            >
              <span className="text-white font-semibold text-sm">
                {(Number(noVotes) / 1e6).toFixed(2)} USDC
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Voting Interface */}
      {!resolved && !hasVoted && address && (
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 space-y-4">
          <h3 className="text-xl font-bold">Cast Your Vote</h3>

          <div>
            <label className="block text-sm font-medium mb-2">Your Vote</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setVoteChoice(true)}
                className={`py-3 rounded-lg font-semibold transition-all transform hover:scale-105 ${
                  voteChoice
                    ? 'bg-green-600 text-white shadow-lg'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                FOR ✓
              </button>
              <button
                onClick={() => setVoteChoice(false)}
                className={`py-3 rounded-lg font-semibold transition-all transform hover:scale-105 ${
                  !voteChoice
                    ? 'bg-red-600 text-white shadow-lg'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                AGAINST ✗
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Stake Amount (USDC)</label>
            <input
              type="number"
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              min="1"
              step="1"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="10"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Winners split the losing stakes proportionally
            </p>
          </div>

          <button
            onClick={handleVote}
            className="w-full btn-primary py-3 text-lg font-bold transform hover:scale-105 transition-transform"
          >
            Vote {voteChoice ? 'FOR' : 'AGAINST'} with {stakeAmount} USDC
          </button>
        </div>
      )}

      {hasVoted && !resolved && (
        <div className="bg-blue-100 dark:bg-blue-900/40 rounded-lg p-4 text-center">
          <p className="text-blue-800 dark:text-blue-200 font-semibold">
            ✅ You have voted! Waiting for voting period to end...
          </p>
        </div>
      )}

      {resolved && (
        <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4 text-center">
          <p className="text-lg font-semibold mb-2">
            Dispute Resolved: {finalOutcome ? 'FOR' : 'AGAINST'} wins
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Winners can now claim their rewards
          </p>
        </div>
      )}
    </div>
  );
}
