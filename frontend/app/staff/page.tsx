'use client';

import { useState, useEffect, useCallback } from 'react';
import { LayoutDashboard, Users, PhoneCall } from 'lucide-react';
import TicketList from '@/components/TicketList';
import StatsCard from '@/components/StatsCard';
import {
  getQueues,
  getQueueTickets,
  getNextTicket,
  getQueueStats,
  callTicket,
  serveTicket,
  skipTicket,
  type Queue,
  type Ticket,
  type QueueStats,
} from '@/lib/api';

function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function StaffPage() {
  const [queues, setQueues] = useState<Queue[]>([]);
  const [selectedQueueId, setSelectedQueueId] = useState('');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [nextTicket, setNextTicket] = useState<Ticket | null>(null);
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  const fetchQueues = useCallback(async () => {
    try {
      const data = await getQueues();
      setQueues(data);
      if (data.length > 0 && !selectedQueueId) {
        setSelectedQueueId(data[0].id);
      }
    } catch {
      setError('Failed to load queues');
    } finally {
      setLoading(false);
    }
  }, [selectedQueueId]);

  useEffect(() => { fetchQueues(); }, [fetchQueues]);

  const fetchQueueData = useCallback(async () => {
    if (!selectedQueueId) return;
    try {
      const [ticketsData, nextData, statsData] = await Promise.all([
        getQueueTickets(selectedQueueId),
        getNextTicket(selectedQueueId),
        getQueueStats(selectedQueueId),
      ]);
      setTickets(ticketsData);
      setNextTicket(nextData);
      setStats(statsData);
      setError('');
    } catch {
      setError('Failed to fetch queue data');
    }
  }, [selectedQueueId]);

  useEffect(() => {
    fetchQueueData();
  }, [fetchQueueData]);

  useEffect(() => {
    if (!selectedQueueId) return;
    const interval = setInterval(fetchQueueData, 3000);
    return () => clearInterval(interval);
  }, [selectedQueueId, fetchQueueData]);

  const nowServing = tickets.find((t) => t.status === 'called');

  const handleCall = async (id: string) => {
    setActionLoading(id);
    try {
      await callTicket(id);
      await fetchQueueData();
    } catch {
      setError('Failed to call ticket');
    } finally {
      setActionLoading('');
    }
  };

  const handleServe = async (id: string) => {
    setActionLoading(id);
    try {
      await serveTicket(id);
      await fetchQueueData();
    } catch {
      setError('Failed to mark served');
    } finally {
      setActionLoading('');
    }
  };

  const handleSkip = async (id: string) => {
    setActionLoading(id);
    try {
      await skipTicket(id);
      await fetchQueueData();
    } catch {
      setError('Failed to skip ticket');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Staff Portal</h1>
          <p className="text-gray-600">Manage your queue and serve customers.</p>
        </div>
        <LayoutDashboard className="w-8 h-8 text-gray-400" />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Select Queue</label>
        <select
          value={selectedQueueId}
          onChange={(e) => setSelectedQueueId(e.target.value)}
          className="w-full max-w-md rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {queues.map((q) => (
            <option key={q.id} value={q.id}>
              {q.name}{q.location_name ? ` — ${q.location_name}` : ''}
            </option>
          ))}
        </select>
      </div>

      {selectedQueueId && (
        <>
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <StatsCard label="Waiting" value={stats.waiting} color="yellow" />
              <StatsCard label="Called" value={stats.called} color="blue" />
              <StatsCard label="Served" value={stats.served} color="green" />
              <StatsCard label="Skipped" value={stats.skipped} color="red" />
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Now Serving</h2>
            {nowServing ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                    <PhoneCall className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      #{nowServing.ticket_number}
                    </p>
                    <p className="text-sm text-gray-600">{nowServing.customer_name}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleServe(nowServing.id)}
                  disabled={actionLoading === nowServing.id}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  {actionLoading === nowServing.id ? '...' : 'Mark Served'}
                </button>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p>No one is being served</p>
                {nextTicket && (
                  <button
                    onClick={() => handleCall(nextTicket.id)}
                    disabled={actionLoading === nextTicket.id}
                    className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    <PhoneCall className="w-4 h-4" />
                    {actionLoading === nextTicket.id ? '...' : 'Call Next'}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Waiting List</h2>
              {nextTicket && !nowServing && (
                <button
                  onClick={() => handleCall(nextTicket.id)}
                  disabled={actionLoading === nextTicket.id}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  <PhoneCall className="w-4 h-4" />
                  {actionLoading === nextTicket.id ? '...' : 'Call Next'}
                </button>
              )}
            </div>
            <TicketList
              tickets={tickets.filter((t) => t.status !== 'served')}
              onCall={handleCall}
              onServe={handleServe}
              onSkip={handleSkip}
              showActions
            />
          </div>
        </>
      )}
    </div>
  );
}
