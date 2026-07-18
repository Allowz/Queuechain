import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database import engine, Base
from models import Organization, Location, Queue, Ticket, ServiceEvent  # noqa: F401
from routes import queues, tickets

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="QueueChain API",
    description="Queue management platform backend with on-chain verification",
    version="1.0.0",
    redirect_slashes=False,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables created")
        async with engine.connect() as conn:
            await conn.run_sync(lambda _: logger.info("Database connection OK"))
    except Exception as exc:
        logger.warning("Database connection failed: %s", exc)


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok"}


app.include_router(queues.router)
app.include_router(tickets.router)
