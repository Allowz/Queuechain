'use client';

import { Check, SkipForward, PhoneCall, User } from 'lucide-react';
import type { Ticket } from '@/lib/api';

const statusConfig: Record<string, { label: string; class: string }> = {
  waiting: { label: 'Waiting', class: 'bg-yellow-100 text-yellow-800' },
  called: { label: 'Called', class: 'bg-blue-100 text-blue-800' },
  served: { label: 'Served', class: 'bg-green-100 text-green-800' },
  skipped: { label: 'Skipped', class: 'bg-red-100 text-red-800' },
};

export default function TicketList({
  tickets,
  onCall,
  onServe,
  onSkip,
  showActions = false,
}: {
  tickets: Ticket[];
  onCall?: (id: string) => void;
  onServe?: (id: string) => void;
  onSkip?: (id: string) => void;
  showActions?: boolean;
}) {
  if (tickets.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <User className="w-12 h-12 mx-auto mb-3 opacity-40" />
        <p>No tickets yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tickets.map((ticket) => {
        const config = statusConfig[ticket.status] || statusConfig.waiting;
        return (
          <div
            key={ticket.id}
            className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-4 py-3"
          >
            <div className="flex items-center gap-4">
              <span className="text-lg font-bold text-gray-900 w-10">
                #{ticket.ticket_number}
              </span>
              <div>
                <p className="text-sm font-medium text-gray-900">{ticket.customer_name}</p>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${config.class}`}
                >
                  {config.label}
                </span>
                {ticket.position != null && ticket.status === 'waiting' && (
                  <span className="text-xs text-gray-500 ml-2">
                    Position: {ticket.position}
                  </span>
                )}
              </div>
            </div>
            {showActions && ticket.status === 'waiting' && (
              <div className="flex items-center gap-1">
                {onCall && (
                  <button
                    onClick={() => onCall(ticket.id)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Call"
                  >
                    <PhoneCall className="w-4 h-4" />
                  </button>
                )}
                {onSkip && (
                  <button
                    onClick={() => onSkip(ticket.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Skip"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
            {showActions && ticket.status === 'called' && onServe && (
              <button
                onClick={() => onServe(ticket.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-green-700 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
                Serve
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
