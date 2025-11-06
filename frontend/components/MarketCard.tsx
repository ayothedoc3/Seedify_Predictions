import Link from 'next/link';

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);

  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function formatTimeUntil(date: Date): string {
  const seconds = Math.floor((date.getTime() - new Date().getTime()) / 1000);

  if (seconds < 60) return `in ${seconds} seconds`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `in ${minutes} minute${minutes > 1 ? 's' : ''}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${hours} hour${hours > 1 ? 's' : ''}`;
  const days = Math.floor(hours / 24);
  return `in ${days} day${days > 1 ? 's' : ''}`;
}

interface MarketCardProps {
  id: number;
  question: string;
  resolutionTime: number;
  resolved: boolean;
  outcome?: boolean;
  yesPool?: bigint;
  noPool?: bigint;
}

export default function MarketCard({
  id,
  question,
  resolutionTime,
  resolved,
  outcome,
  yesPool,
  noPool,
}: MarketCardProps) {
  const resolutionDate = new Date(resolutionTime * 1000);
  const isPast = resolutionDate < new Date();

  return (
    <Link href={`/markets/${id}`}>
      <div className="card hover:shadow-xl transition-shadow duration-200 cursor-pointer h-full">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex-1">
            {question}
          </h3>
          {resolved && (
            <span
              className={`ml-2 px-3 py-1 rounded-full text-sm font-semibold ${
                outcome
                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                  : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
              }`}
            >
              {outcome ? 'YES ✓' : 'NO ✗'}
            </span>
          )}
        </div>

        <div className="space-y-2">
          {/* Resolution Time */}
          <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
            <span className="mr-2">⏰</span>
            {resolved ? (
              <span>Resolved {formatTimeAgo(resolutionDate)}</span>
            ) : isPast ? (
              <span className="text-yellow-600 dark:text-yellow-400">
                Resolving soon...
              </span>
            ) : (
              <span>Resolves {formatTimeUntil(resolutionDate)}</span>
            )}
          </div>

          {/* Pools */}
          {yesPool !== undefined && noPool !== undefined && (
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-2 text-center">
                <div className="text-xs text-gray-600 dark:text-gray-400">YES Pool</div>
                <div className="text-sm font-semibold text-green-700 dark:text-green-400">
                  {(Number(yesPool) / 1e6).toFixed(2)} USDC
                </div>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-2 text-center">
                <div className="text-xs text-gray-600 dark:text-gray-400">NO Pool</div>
                <div className="text-sm font-semibold text-red-700 dark:text-red-400">
                  {(Number(noPool) / 1e6).toFixed(2)} USDC
                </div>
              </div>
            </div>
          )}

          {/* Status */}
          <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
            <span
              className={`text-xs font-medium px-2 py-1 rounded ${
                resolved
                  ? 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
              }`}
            >
              {resolved ? 'Resolved' : 'Active'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
