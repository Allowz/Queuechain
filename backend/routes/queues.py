import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from database import get_db
from models import Queue, ServiceEvent, Ticket
from schemas import (
    QueueCreate,
    QueueListResponse,
    QueueResponse,
    QueueStatsResponse,
    ServiceEventResponse,
    TicketResponse,
)

router = APIRouter(prefix="/queues", tags=["queues"])


@router.post("", response_model=QueueResponse, status_code=201)
async def create_queue(data: QueueCreate, db: AsyncSession = Depends(get_db)):
    """Create a new queue under a location."""
    queue = Queue(location_id=data.location_id, name=data.name, status=data.status)
    db.add(queue)
    await db.commit()
    await db.refresh(queue)
    return queue


@router.get("", response_model=QueueListResponse)
async def list_queues(
    location_id: uuid.UUID | None = Query(None),
    status: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """List queues, optionally filtered by location_id and/or status."""
    stmt = select(Queue)
    if location_id:
        stmt = stmt.where(Queue.location_id == location_id)
    if status:
        stmt = stmt.where(Queue.status == status)
    result = await db.execute(stmt)
    queues = result.scalars().all()
    return QueueListResponse(queues=[QueueResponse.model_validate(q) for q in queues], total=len(queues))


@router.get("/{queue_id}", response_model=QueueResponse)
async def get_queue(queue_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Get details for a single queue."""
    result = await db.execute(select(Queue).where(Queue.id == queue_id))
    queue = result.scalar_one_or_none()
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")
    return queue


@router.get("/{queue_id}/tickets", response_model=list[TicketResponse])
async def get_queue_tickets(queue_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Get all tickets for a given queue."""
    result = await db.execute(
        select(Ticket)
        .where(Ticket.queue_id == queue_id)
        .order_by(Ticket.position)
    )
    tickets = result.scalars().all()
    return [TicketResponse.model_validate(t) for t in tickets]


@router.get("/{queue_id}/stats", response_model=QueueStatsResponse)
async def get_queue_stats(queue_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Get statistics for a queue: counts per status and average wait time."""
    result = await db.execute(select(Queue).where(Queue.id == queue_id))
    queue = result.scalar_one_or_none()
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")

    waiting_count = await _count_by_status(db, queue_id, "waiting")
    called_count = await _count_by_status(db, queue_id, "called")
    served_count = await _count_by_status(db, queue_id, "served")
    skipped_count = await _count_by_status(db, queue_id, "skipped")

    avg_wait = await _avg_wait_time_minutes(db, queue_id)

    return QueueStatsResponse(
        queue_id=queue.id,
        queue_name=queue.name,
        waiting_count=waiting_count,
        called_count=called_count,
        served_count=served_count,
        skipped_count=skipped_count,
        avg_wait_time_minutes=avg_wait,
    )


async def _count_by_status(db: AsyncSession, queue_id: uuid.UUID, status: str) -> int:
    result = await db.execute(
        select(func.count(Ticket.id)).where(Ticket.queue_id == queue_id, Ticket.status == status)
    )
    return result.scalar() or 0


async def _avg_wait_time_minutes(db: AsyncSession, queue_id: uuid.UUID) -> float | None:
    """Compute average wait time (minutes) from 'created' to 'served' for served tickets."""
    result = await db.execute(
        select(
            ServiceEvent.ticket_id,
            func.min(ServiceEvent.created_at).filter(ServiceEvent.event_type == "created").label("created_at"),
            func.min(ServiceEvent.created_at).filter(ServiceEvent.event_type == "served").label("served_at"),
        )
        .select_from(ServiceEvent)
        .join(Ticket, ServiceEvent.ticket_id == Ticket.id)
        .where(Ticket.queue_id == queue_id)
        .group_by(ServiceEvent.ticket_id)
        .having(func.min(ServiceEvent.created_at).filter(ServiceEvent.event_type == "served").isnot(None))
    )
    rows = result.all()
    if not rows:
        return None
    total = 0.0
    count = 0
    for row in rows:
        diff = row.served_at - row.created_at
        total += diff.total_seconds() / 60
        count += 1
    return round(total / count, 2)
