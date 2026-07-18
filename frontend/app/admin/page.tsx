'use client';

import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Plus, PauseCircle, PlayCircle, XCircle } from 'lucide-react';
import QueueCard from '@/components/QueueCard';
import StatsCard from '@/components/StatsCard';
import {
  getQueues,
  getQueueStats,
  type Queue,
  type QueueStats,
} from '@/lib/api';

function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function AdminPage() {
  const [queues, setQueues] = useState<Queue[]>([]);
  const [statsMap, setStatsMap] = useState<Record<string, QueueStats>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      setError('');
      const data = await getQueues();
      setQueues(data);
      const statsResults = await Promise.allSettled(
        data.map((q) => getQueueStats(q.id))
      );
      const map: Record<string, QueueStats> = {};
      statsResults.forEach((result, i) => {
        if (result.status === 'fulfilled') {
          map[data[i].id] = result.value;
        }
      });
      setStatsMap(map);
    } catch {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const totals = Object.values(statsMap).reduce(
    (acc, s) => ({
      waiting: acc.waiting + s.waiting,
      served: acc.served + s.served,
      skipped: acc.skipped + s.skipped,
    }),
    { waiting: 0, served: 0, skipped: 0 }
  );

  const statusIcon = (status: string) => {
    switch (status) {
      case 'active': return <PlayCircle className="w-5 h-5 text-green-500" />;
      case 'paused': return <PauseCircle className="w-5 h-5 text-yellow-500" />;
      case 'closed': return <XCircle className="w-5 h-5 text-red-500" />;
      default: return null;
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Admin Dashboard</h1>
          <p className="text-gray-600">Monitor and manage all queues across locations.</p>
        </div>
        <ShieldCheck className="w-8 h-8 text-gray-400" />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatsCard label="Total Queues" value={queues.length} color="blue" />
        <StatsCard label="Active Queues" value={queues.filter((q) => q.status === 'active').length} color="green" />
        <StatsCard label="Total Waiting" value={totals.waiting} color="yellow" />
        <StatsCard label="Total Served" value={totals.served} color="green" />
      </div>

      {queues.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Queue Details</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {queues.map((q) => {
              const s = statsMap[q.id];
              return (
                <div key={q.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    {statusIcon(q.status)}
                    <div>
                      <p className="text-sm font-medium text-gray-900">{q.name}</p>
                      {q.location_name && (
                        <p className="text-xs text-gray-500">{q.location_name}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    {s && (
                      <>
                        <span className="text-yellow-600 font-medium">{s.waiting} waiting</span>
                        <span className="text-green-600 font-medium">{s.served} served</span>
                        <span className="text-red-600 font-medium">{s.skipped} skipped</span>
                      </>
                    )}
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        q.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : q.status === 'paused'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">All Queues</h2>
        {queues.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Plus className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p>No queues found</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {queues.map((q) => (
              <QueueCard key={q.id} queue={q} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
