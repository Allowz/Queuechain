'use client';

import { Users, MapPin, Clock } from 'lucide-react';
import type { Queue } from '@/lib/api';

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  paused: 'bg-yellow-100 text-yellow-800',
  closed: 'bg-red-100 text-red-800',
};

export default function QueueCard({ queue, onClick }: { queue: Queue; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow cursor-pointer"
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-900">{queue.name}</h3>
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            statusColors[queue.status] || 'bg-gray-100 text-gray-800'
          }`}
        >
          {queue.status}
        </span>
      </div>
      {queue.location_name && (
        <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-2">
          <MapPin className="w-4 h-4" />
          {queue.location_name}
        </div>
      )}
      <div className="flex items-center gap-4 text-sm text-gray-500">
        <div className="flex items-center gap-1.5">
          <Users className="w-4 h-4" />
          <span>{queue.waiting_count ?? 0} waiting</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-4 h-4" />
          <span>{new Date(queue.created_at).toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  );
}
