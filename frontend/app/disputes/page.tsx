'use client';

import Link from 'next/link';

export default function DisputesPage() {
  // In a full implementation, this would fetch all active disputes
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Active Disputes</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Vote on disputes to earn rewards
        </p>
      </div>

      <div className="card text-center py-12">
        <p className="text-gray-600 dark:text-gray-400 text-lg">
          No active disputes at the moment.
        </p>
        <Link href="/markets" className="btn-primary mt-4 inline-block">
          Browse Markets
        </Link>
      </div>

      <div className="card">
        <h2 className="text-2xl font-bold mb-4">How Disputes Work</h2>
        <div className="space-y-4 text-gray-700 dark:text-gray-300">
          <div className="flex items-start space-x-3">
            <span className="text-2xl">1️⃣</span>
            <div>
              <h3 className="font-bold">Create a Dispute</h3>
              <p>Stake 100 USDC if you believe a market was resolved incorrectly</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <span className="text-2xl">2️⃣</span>
            <div>
              <h3 className="font-bold">Community Votes</h3>
              <p>Other users stake USDC to vote FOR or AGAINST your proposed outcome</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <span className="text-2xl">3️⃣</span>
            <div>
              <h3 className="font-bold">Winners Split the Pool</h3>
              <p>After 30 minutes, winning voters split the losing stakes proportionally</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
