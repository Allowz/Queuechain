const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export interface Queue {
  id: string;
  name: string;
  location_id: string;
  location_name?: string;
  status: 'active' | 'paused' | 'closed';
  created_at: string;
  waiting_count?: number;
}

export interface Ticket {
  id: string;
  queue_id: string;
  customer_name: string;
  ticket_number: number;
  status: 'waiting' | 'called' | 'served' | 'skipped';
  position?: number;
  tx_hash?: string;
  called_at?: string;
  served_at?: string;
  created_at: string;
}

export interface QueueStats {
  total: number;
  waiting: number;
  called: number;
  served: number;
  skipped: number;
  avg_wait_time?: number;
}

export interface Location {
  id: string;
  name: string;
  address?: string;
}

export function getQueues(locationId?: string, status?: string) {
  const params = new URLSearchParams();
  if (locationId) params.set('location_id', locationId);
  if (status) params.set('status', status);
  const qs = params.toString();
  return fetchApi<Queue[]>(`/api/queues${qs ? `?${qs}` : ''}`);
}

export function getQueue(id: string) {
  return fetchApi<Queue>(`/api/queues/${id}`);
}

export function getQueueTickets(id: string) {
  return fetchApi<Ticket[]>(`/api/queues/${id}/tickets`);
}

export function getQueueStats(id: string) {
  return fetchApi<QueueStats>(`/api/queues/${id}/stats`);
}

export function createTicket(queueId: string, customerName: string) {
  return fetchApi<Ticket>('/api/tickets', {
    method: 'POST',
    body: JSON.stringify({ queue_id: queueId, customer_name: customerName }),
  });
}

export function getTicket(id: string) {
  return fetchApi<Ticket>(`/api/tickets/${id}`);
}

export function callTicket(id: string) {
  return fetchApi<Ticket>(`/api/tickets/${id}/call`, { method: 'POST' });
}

export function serveTicket(id: string) {
  return fetchApi<Ticket>(`/api/tickets/${id}/serve`, { method: 'POST' });
}

export function skipTicket(id: string) {
  return fetchApi<Ticket>(`/api/tickets/${id}/skip`, { method: 'POST' });
}

export function getNextTicket(queueId: string) {
  return fetchApi<Ticket | null>(`/api/queues/${queueId}/next`);
}
