'use client';

import { useState } from 'react';
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { ORACLE_MARKET_ADDRESS, ORACLE_MARKET_ABI } from '../../lib/contracts';
import { useRouter } from 'next/navigation';

export default function CreateMarketPage() {
  const router = useRouter();
  const [question, setQuestion] = useState('');
  const [hours, setHours] = useState('24');

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const resolutionTime = Math.floor(Date.now() / 1000) + parseInt(hours) * 3600;

    try {
      writeContract({
        address: ORACLE_MARKET_ADDRESS,
        abi: ORACLE_MARKET_ABI,
        functionName: 'createMarket',
        args: [question, BigInt(resolutionTime)],
      });
    } catch (error) {
      console.error('Error creating market:', error);
    }
  };

  if (isSuccess) {
    setTimeout(() => router.push('/markets'), 2000);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card">
        <h1 className="text-3xl font-bold mb-6">Create a New Market</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">
              Question
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Will Bitcoin hit $100k by December 31, 2024?"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Ask a yes/no question that can be objectively verified
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Resolution Time (Hours from now)
            </label>
            <input
              type="number"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              min="1"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Oracle will resolve within 10 minutes after this time
            </p>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
            <h3 className="font-semibold mb-2">How it works:</h3>
            <ul className="text-sm space-y-1 text-gray-700 dark:text-gray-300">
              <li>• Your market will be created on-chain</li>
              <li>• At resolution time, our AI oracle will automatically resolve it</li>
              <li>• Users can dispute within 24 hours if they disagree</li>
              <li>• Community votes on disputes for 30 minutes</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={isPending || isConfirming}
            className="w-full btn-primary py-3 text-lg font-semibold"
          >
            {isPending || isConfirming ? 'Creating Market...' : isSuccess ? '✓ Market Created!' : 'Create Market'}
          </button>
        </form>
      </div>

      {isSuccess && (
        <div className="mt-6 bg-green-100 dark:bg-green-900/40 rounded-lg p-4 text-center">
          <p className="text-green-800 dark:text-green-200 font-semibold">
            ✅ Market created successfully! Redirecting...
          </p>
        </div>
      )}
    </div>
  );
}
