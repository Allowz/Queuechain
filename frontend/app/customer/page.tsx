'use client';

import { useState, useEffect, useCallback } from 'react';
import { QrCode, ExternalLink, Clock, User, Hash } from 'lucide-react';
import QueueCard from '@/components/QueueCard';
import StatsCard from '@/components/StatsCard';
import { getQueues, createTicket, getTicket, getQueueStats, type Queue, type Ticket, type QueueStats } from '@/lib/api';

const MONAD_EXPLORER_TX = 'https://testnet.monadexplorer.com/tx';

function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );
}

export default function CustomerPage() {
  const [queues, setQueues] = useState<Queue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedQueue, setSelectedQueue] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);

  const fetchQueues = useCallback(async () => {
    try {
      setError('');
      const data = await getQueues(undefined, 'active');
      setQueues(data);
    } catch {
      setError('Failed to load queues');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchQueues(); }, [fetchQueues]);

  useEffect(() => {
    if (!ticket) return;
    const interval = setInterval(async () => {
      try {
        const updated = await getTicket(ticket.id);
        setTicket(updated);
      } catch {
        // ignore polling errors
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [ticket?.id]);

  useEffect(() => {
    if (!ticket) return;
    getQueueStats(ticket.queue_id)
      .then(setQueueStats)
      .catch(() => {});
  }, [ticket]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQueue || !customerName.trim()) return;
    setSubmitting(true);
    try {
      setError('');
      const newTicket = await createTicket(selectedQueue, customerName.trim());
      setTicket(newTicket);
      setCustomerName('');
    } catch {
      setError('Failed to join queue');
    } finally {
      setSubmitting(false);
    }
  };

  if (ticket) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">You're in the queue!</h2>
          <p className="text-gray-600 mb-6">Your ticket has been issued on-chain.</p>

          <div className="inline-flex items-center gap-3 bg-blue-50 rounded-xl px-6 py-4 mb-6">
            <span className="text-sm text-gray-600">Ticket #</span>
            <span className="text-4xl font-bold text-blue-600">{ticket.ticket_number}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <StatsCard label="Position" value={ticket.position ?? '-'} color="blue" />
            <StatsCard label="Status" value={ticket.status} color={ticket.status === 'waiting' ? 'yellow' : 'green'} />
          </div>

          {queueStats && ticket.status === 'waiting' && (
            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <p className="text-sm text-gray-600">
                ~{queueStats.avg_wait_time ?? 5} min estimated wait &middot;{' '}
                {queueStats.waiting} people ahead
              </p>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6">
            <Clock className="w-4 h-4" />
            Joined {new Date(ticket.created_at).toLocaleTimeString()}
          </div>

          {ticket.tx_hash && (
            <a
              href={`${MONAD_EXPLORER_TX}/${ticket.tx_hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              <Hash className="w-4 h-4" />
              Verify on Monad Explorer
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          <button
            onClick={() => setTicket(null)}
            className="block w-full mt-6 text-sm text-gray-500 hover:text-gray-700"
          >
            Join a different queue
          </button>
        </div>
      </div>
    );
  }

  if (loading) return <Spinner />;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Customer Portal</h1>
        <p className="text-gray-600">Join a queue and track your position in real-time.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Join a Queue</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Queue</label>
            <select
              value={selectedQueue}
              onChange={(e) => setSelectedQueue(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Choose a queue...</option>
              {queues.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.name}{q.location_name ? ` — ${q.location_name}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full pl-10 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting || !selectedQueue || !customerName.trim()}
            className="w-full bg-blue-600 text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Joining...' : 'Join Queue'}
          </button>
        </div>
      </form>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Active Queues</h2>
        {queues.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No active queues available</p>
        ) : (
          <div className="grid gap-4">
            {queues.map((q) => (
              <QueueCard
                key={q.id}
                queue={q}
                onClick={() => {
                  setSelectedQueue(q.id);
                  document.querySelector('form')?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
