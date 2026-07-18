import asyncio
import logging
from typing import Any

from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware

from config import settings

logger = logging.getLogger(__name__)

QUEUE_MANAGER_ABI = [
    {
        "inputs": [
            {"internalType": "bytes32", "name": "ticketId", "type": "bytes32"},
            {"internalType": "bytes32", "name": "queueId", "type": "bytes32"},
        ],
        "name": "createTicket",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "bytes32", "name": "ticketId", "type": "bytes32"}],
        "name": "markServed",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "bytes32", "name": "ticketId", "type": "bytes32"}],
        "name": "getTicket",
        "outputs": [
            {"internalType": "bytes32", "name": "queueId", "type": "bytes32"},
            {"internalType": "bool", "name": "served", "type": "bool"},
            {"internalType": "uint256", "name": "createdAt", "type": "uint256"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
]


class MonadService:
    """Service for interacting with the Monad QueueManager smart contract."""

    def __init__(self) -> None:
        self.w3: Web3 | None = None
        self.contract: Any = None
        self.account: Any = None
        self._initialized = False
        self._init_attempted = False

    def _ensure_initialized(self) -> None:
        if self._init_attempted:
            return
        self._init_attempted = True

        if not settings.CONTRACT_ADDRESS or settings.CONTRACT_ADDRESS == "0x0000000000000000000000000000000000000000":
            logger.warning("CONTRACT_ADDRESS not set; Monad service disabled.")
            return

        try:
            self.w3 = Web3(Web3.HTTPProvider(settings.MONAD_RPC_URL))
            self.w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)

            if not self.w3.is_connected():
                logger.warning("Cannot connect to Monad RPC; Monad service disabled.")
                return

            self.contract = self.w3.eth.contract(
                address=Web3.to_checksum_address(settings.CONTRACT_ADDRESS),
                abi=QUEUE_MANAGER_ABI,
            )

            if settings.PRIVATE_KEY:
                self.account = self.w3.eth.account.from_key(settings.PRIVATE_KEY)

            self._initialized = True
            logger.info("Monad service initialized.")
        except Exception as exc:
            logger.warning("Monad service initialization failed: %s", exc)

    def _to_bytes32(self, uuid_str: str) -> bytes:
        return Web3.to_bytes(hexstr=uuid_str.replace("-", "")).ljust(32, b"\x00")

    def _build_tx(self, func_call: Any) -> dict[str, Any]:
        tx = func_call.build_transaction({
            "from": self.account.address,
            "nonce": self.w3.eth.get_transaction_count(self.account.address),
        })
        tx["gas"] = int(tx.get("gas", 200000) * 1.2)
        return tx

    def _sign_and_send(self, tx: dict[str, Any]) -> str:
        signed = self.account.sign_transaction(tx)
        tx_hash = self.w3.eth.send_raw_transaction(signed.raw_transaction)
        return tx_hash.hex()

    def create_ticket_proof(self, ticket_id: str, queue_id: str) -> str | None:
        """Create a ticket proof on-chain. Returns the tx hash or None."""
        self._ensure_initialized()
        if not self._initialized:
            return None
        try:
            func_call = self.contract.functions.createTicket(
                self._to_bytes32(ticket_id),
                self._to_bytes32(queue_id),
            )
            tx = self._build_tx(func_call)
            return self._sign_and_send(tx)
        except Exception as exc:
            logger.error("create_ticket_proof failed: %s", exc)
            return None

    def create_ticket_proof_async(self, ticket_id: str, queue_id: str) -> None:
        """Fire-and-forget async call to create a ticket proof on-chain."""
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            loop.run_in_executor(None, self.create_ticket_proof, ticket_id, queue_id)
        finally:
            loop.close()

    def mark_ticket_served(self, ticket_id: str) -> str | None:
        """Mark a ticket as served on-chain. Returns the tx hash or None."""
        self._ensure_initialized()
        if not self._initialized:
            return None
        try:
            func_call = self.contract.functions.markServed(self._to_bytes32(ticket_id))
            tx = self._build_tx(func_call)
            return self._sign_and_send(tx)
        except Exception as exc:
            logger.error("mark_ticket_served failed: %s", exc)
            return None

    def mark_ticket_served_async(self, ticket_id: str) -> None:
        """Fire-and-forget async call to mark a ticket as served on-chain."""
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            loop.run_in_executor(None, self.mark_ticket_served, ticket_id)
        finally:
            loop.close()

    def verify_ticket(self, ticket_id: str) -> dict[str, Any] | None:
        """Verify a ticket's on-chain state. Returns the ticket data or None."""
        self._ensure_initialized()
        if not self._initialized:
            return None
        try:
            result = self.contract.functions.getTicket(self._to_bytes32(ticket_id)).call()
            return {
                "queueId": result[0].hex(),
                "served": result[1],
                "createdAt": result[2],
            }
        except Exception as exc:
            logger.error("verify_ticket failed: %s", exc)
            return None
