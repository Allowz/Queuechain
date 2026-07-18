"""Seed the database with test data for development."""

import asyncio
import uuid

from sqlalchemy import select

from database import async_session
from models import Location, Organization, Queue, ServiceEvent, Ticket


async def seed():
    async with async_session() as db:
        existing = await db.execute(select(Organization).limit(1))
        if existing.scalar_one_or_none():
            print("Database already seeded. Skipping.")
            return

        org = Organization(id=uuid.uuid4(), name="QueueChain Demo")
        db.add(org)
        await db.flush()

        loc1 = Location(id=uuid.uuid4(), organization_id=org.id, name="Main Branch", address="123 Main St")
        loc2 = Location(id=uuid.uuid4(), organization_id=org.id, name="West Side", address="456 Oak Ave")
        db.add_all([loc1, loc2])
        await db.flush()

        q1 = Queue(id=uuid.uuid4(), location_id=loc1.id, name="Customer Service", status="active")
        q2 = Queue(id=uuid.uuid4(), location_id=loc1.id, name="Express Checkout", status="active")
        q3 = Queue(id=uuid.uuid4(), location_id=loc2.id, name="Returns", status="closed")
        db.add_all([q1, q2, q3])
        await db.flush()

        customers = [
            ("Alice", q1.id, "waiting"),
            ("Bob", q1.id, "waiting"),
            ("Charlie", q1.id, "called"),
            ("Diana", q1.id, "served"),
            ("Eve", q1.id, "skipped"),
            ("Frank", q2.id, "waiting"),
            ("Grace", q2.id, "waiting"),
            ("Hank", q2.id, "called"),
            ("Ivy", q2.id, "served"),
            ("Jack", q3.id, "served"),
        ]

        tickets = []
        events = []
        for idx, (name, qid, status) in enumerate(customers, start=1):
            t = Ticket(
                id=uuid.uuid4(),
                queue_id=qid,
                customer_name=name,
                position=idx,
                status=status,
            )
            tickets.append(t)
            db.add(t)
            await db.flush()
            events.append(ServiceEvent(ticket_id=t.id, event_type="created"))

        served_tickets = [t for t in tickets if t.status == "served"]
        for t in served_tickets:
            events.append(ServiceEvent(ticket_id=t.id, event_type="called"))
            events.append(ServiceEvent(ticket_id=t.id, event_type="served"))

        called_tickets = [t for t in tickets if t.status == "called"]
        for t in called_tickets:
            events.append(ServiceEvent(ticket_id=t.id, event_type="called"))

        skipped_tickets = [t for t in tickets if t.status == "skipped"]
        for t in skipped_tickets:
            events.append(ServiceEvent(ticket_id=t.id, event_type="called"))
            events.append(ServiceEvent(ticket_id=t.id, event_type="skipped"))

        db.add_all(events)
        await db.commit()

    print("Database seeded with test data.")


if __name__ == "__main__":
    asyncio.run(seed())
