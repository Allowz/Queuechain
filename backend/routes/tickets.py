import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Queue, ServiceEvent, Ticket
from schemas import PositionResponse, ServiceEventResponse, TicketCreate, TicketResponse
from services.monad_service import MonadService

router = APIRouter(prefix="/tickets", tags=["tickets"])

monad_service = MonadService()


async def _next_position(db: AsyncSession, queue_id: uuid.UUID) -> int:
    result = await db.execute(
        select(Ticket).where(Ticket.queue_id == queue_id, Ticket.status == "waiting").order_by(Ticket.position.desc())
    )
    last = result.scalar()
    return (last.position + 1) if last else 1


@router.post("", response_model=TicketResponse, status_code=201)
async def create_ticket(data: TicketCreate, db: AsyncSession = Depends(get_db)):
    """Join a queue by creating a new ticket. Assigns the next position and fires a 'created' event."""
    queue_result = await db.execute(select(Queue).where(Queue.id == data.queue_id))
    queue = queue_result.scalar_one_or_none()
    if not queue:
        raise HTTPException(status_code=404, detail="Queue not found")
    if queue.status != "active":
        raise HTTPException(status_code=400, detail="Queue is not active")

    position = await _next_position(db, data.queue_id)
    ticket = Ticket(queue_id=data.queue_id, customer_name=data.customer_name, position=position)
    db.add(ticket)
    await db.flush()

    event = ServiceEvent(ticket_id=ticket.id, event_type="created")
    db.add(event)
    await db.commit()
    await db.refresh(ticket)

    monad_service.create_ticket_proof_async(str(ticket.id), str(ticket.queue_id))

    return ticket


@router.get("/{ticket_id}", response_model=TicketResponse)
async def get_ticket(ticket_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Get details for a single ticket."""
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/{ticket_id}/call", response_model=ServiceEventResponse)
async def call_ticket(ticket_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Mark a ticket as 'called' (staff calls the next customer)."""
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if ticket.status != "waiting":
        raise HTTPException(status_code=400, detail=f"Cannot call ticket with status '{ticket.status}'")

    ticket.status = "called"
    event = ServiceEvent(ticket_id=ticket.id, event_type="called")
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return event


@router.post("/{ticket_id}/serve", response_model=ServiceEventResponse)
async def serve_ticket(ticket_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Mark a ticket as 'served' (customer has been helped)."""
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if ticket.status not in ("called", "waiting"):
        raise HTTPException(status_code=400, detail=f"Cannot serve ticket with status '{ticket.status}'")

    ticket.status = "served"
    event = ServiceEvent(ticket_id=ticket.id, event_type="served")
    db.add(event)
    await db.commit()
    await db.refresh(event)

    monad_service.mark_ticket_served_async(str(ticket.id))
    return event


@router.post("/{ticket_id}/skip", response_model=ServiceEventResponse)
async def skip_ticket(ticket_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Skip a ticket (customer not present or deferred)."""
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if ticket.status != "waiting":
        raise HTTPException(status_code=400, detail=f"Cannot skip ticket with status '{ticket.status}'")

    ticket.status = "skipped"
    event = ServiceEvent(ticket_id=ticket.id, event_type="skipped")
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return event


@router.get("/next/{queue_id}", response_model=PositionResponse)
async def get_next_ticket(queue_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    """Get the next waiting ticket for a queue (lowest position first)."""
    result = await db.execute(
        select(Ticket)
        .where(Ticket.queue_id == queue_id, Ticket.status == "waiting")
        .order_by(Ticket.position)
        .limit(1)
    )
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="No waiting tickets in this queue")
    return PositionResponse(position=ticket.position, queue_id=ticket.queue_id, customer_name=ticket.customer_name)
