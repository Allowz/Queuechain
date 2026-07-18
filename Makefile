.PHONY: build-contracts test-contracts deploy backend frontend dev

build-contracts:
	cd contracts && forge build

test-contracts:
	cd contracts && forge test

deploy:
	cd contracts && forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast --verify

backend:
	cd backend && uvicorn main:app --reload --port 8000

frontend:
	cd frontend && npm run dev

dev:
	docker-compose up -d

seed:
	cd backend && python seed.py
