#!/usr/bin/env bash
set -euo pipefail

echo "=== QueueChain Deploy Script ==="

# 1. Build and test contracts
echo ">>> Building contracts..."
cd contracts
forge build
echo ">>> Running contract tests..."
forge test
cd ..

# 2. Deploy smart contract (requires MNEMONIC or PRIVATE_KEY env)
if [ -n "${PRIVATE_KEY:-}" ] || [ -n "${MNEMONIC:-}" ]; then
  echo ">>> Deploying QueueManager to Monad testnet..."
  cd contracts
  forge script script/Deploy.s.sol \
    --rpc-url https://testnet-rpc.monad.xyz \
    --broadcast \
    --verify
  cd ..
else
  echo "!!! SKIP deploy: set PRIVATE_KEY or MNEMONIC env var to deploy"
fi

# 3. Install frontend deps
echo ">>> Installing frontend dependencies..."
cd frontend
npm install
cd ..

# 4. Install backend deps
echo ">>> Installing backend dependencies..."
cd backend
pip install -r requirements.txt
cd ..

echo "=== Done ==="
echo ""
echo "To run locally:"
echo "  docker-compose up -d"
echo "Or manually:"
echo "  cd backend && uvicorn main:app --reload"
echo "  cd frontend && npm run dev"
