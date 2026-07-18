# QueueChain

Queue management platform on Monad blockchain. Customers join queues, receive tamper-proof ticket proofs on-chain, and track position in real-time.

## Architecture

```
Frontend (Next.js + Tailwind)
  → Backend API (FastAPI)
    → Supabase/PostgreSQL
    → Redis (optional)
    → Monad Smart Contracts
```

## Project Structure

```
Queuechain/
├── contracts/          # Solidity smart contracts (Foundry)
│   ├── src/QueueManager.sol
│   ├── script/Deploy.s.sol
│   └── test/QueueManager.t.sol
├── backend/            # FastAPI Python backend
│   ├── main.py         # App entry point
│   ├── models.py       # SQLAlchemy ORM models
│   ├── schemas.py      # Pydantic schemas
│   ├── routes/         # API endpoints
│   └── services/       # Monad blockchain service
├── frontend/           # Next.js web app
│   ├── app/            # Pages (customer, staff, admin)
│   ├── components/     # Reusable UI components
│   └── lib/api.ts      # API client
├── docker-compose.yml
└── .github/workflows/  # CI/CD pipelines
```

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.12+
- PostgreSQL (or Supabase)
- Foundry (for contract development)

### 1. Smart Contracts

```bash
cd contracts
forge build
forge test
```

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Copy and edit config
cp ../.env.example ../.env
# Set DATABASE_URL, MONAD_RPC_URL, etc.

uvicorn main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Docker (all services)

```bash
docker-compose up -d
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /queues | Create queue |
| GET | /queues | List queues |
| GET | /queues/{id} | Get queue details |
| GET | /queues/{id}/tickets | List tickets for queue |
| GET | /queues/{id}/stats | Queue statistics |
| POST | /tickets | Create ticket (join queue) |
| GET | /tickets/{id} | Get ticket details |
| POST | /tickets/{id}/call | Call next ticket |
| POST | /tickets/{id}/serve | Mark ticket served |
| POST | /tickets/{id}/skip | Skip ticket |
| GET | /tickets/next/{queue_id} | Get next waiting ticket |

## Smart Contract (Monad)

`QueueManager` at `contracts/src/QueueManager.sol`:
- `createTicketProof(queueId, hash)` → ticketId
- `markTicketServed(ticketId)` → event
- `markTicketSkipped(ticketId)` → event
- `verifyTicket(ticketId)` → ticket data

## User Roles

- **Customer**: Join queue, view position, verify on-chain
- **Staff**: Create queues, call/serve/skip tickets
- **Admin**: Manage locations, view analytics, configure policies

## Deploy

```bash
make deploy  # Deploys smart contract to Monad testnet
make seed    # Seeds test data
```
