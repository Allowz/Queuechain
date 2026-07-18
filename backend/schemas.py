import uuid
from datetime import datetime

from pydantic import BaseModel, Field


# --- Queue Schemas ---

class QueueCreate(BaseModel):
    location_id: uuid.UUID | None = None
    name: str = Field(..., min_length=1, max_length=200)
    status: str = "active"


class QueueResponse(BaseModel):
    id: uuid.UUID
    location_id: uuid.UUID | None = None
    name: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class QueueListResponse(BaseModel):
    queues: list[QueueResponse]
    total: int


# --- Ticket Schemas ---

class TicketCreate(BaseModel):
    queue_id: uuid.UUID
    customer_name: str = Field(..., min_length=1, max_length=200)


class TicketResponse(BaseModel):
    id: uuid.UUID
    queue_id: uuid.UUID
    customer_name: str
    position: int
    status: str
    created_at: datetime
    tx_hash: str | None

    model_config = {"from_attributes": True}


class PositionResponse(BaseModel):
    position: int
    queue_id: uuid.UUID
    customer_name: str


# --- Service Event Schemas ---

class ServiceEventResponse(BaseModel):
    id: uuid.UUID
    ticket_id: uuid.UUID
    event_type: str
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Stats Schema ---

class QueueStatsResponse(BaseModel):
    queue_id: uuid.UUID
    queue_name: str
    waiting_count: int
    called_count: int
    served_count: int
    skipped_count: int
    avg_wait_time_minutes: float | None
