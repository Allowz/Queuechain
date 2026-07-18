// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";

contract QueueManager is Ownable {
    struct Ticket {
        string queueId;
        uint256 timestamp;
        bytes32 hash;
        bool served;
        bool skipped;
    }

    uint256 private _nextTicketId;

    mapping(uint256 => Ticket) public tickets;

    event TicketCreated(uint256 indexed ticketId, string indexed queueId, uint256 timestamp, bytes32 hash);
    event TicketServed(uint256 indexed ticketId, uint256 timestamp);
    event TicketSkipped(uint256 indexed ticketId, uint256 timestamp);

    error TicketAlreadyServed(uint256 ticketId);
    error TicketAlreadySkipped(uint256 ticketId);
    error TicketDoesNotExist(uint256 ticketId);

    constructor() Ownable(msg.sender) {}

    function createTicketProof(string memory queueId, bytes32 hash) external returns (uint256 ticketId) {
        ticketId = _nextTicketId;
        _nextTicketId++;

        tickets[ticketId] = Ticket({
            queueId: queueId,
            timestamp: block.timestamp,
            hash: hash,
            served: false,
            skipped: false
        });

        emit TicketCreated(ticketId, queueId, block.timestamp, hash);
    }

    function markTicketServed(uint256 ticketId) external onlyOwner {
        Ticket storage ticket = tickets[ticketId];

        if (ticket.served) revert TicketAlreadyServed(ticketId);
        if (ticket.skipped) revert TicketAlreadySkipped(ticketId);
        if (bytes(ticket.queueId).length == 0) revert TicketDoesNotExist(ticketId);

        ticket.served = true;
        emit TicketServed(ticketId, block.timestamp);
    }

    function markTicketSkipped(uint256 ticketId) external onlyOwner {
        Ticket storage ticket = tickets[ticketId];

        if (ticket.skipped) revert TicketAlreadySkipped(ticketId);
        if (ticket.served) revert TicketAlreadyServed(ticketId);
        if (bytes(ticket.queueId).length == 0) revert TicketDoesNotExist(ticketId);

        ticket.skipped = true;
        emit TicketSkipped(ticketId, block.timestamp);
    }

    function verifyTicket(uint256 ticketId) external view returns (bool exists, string memory queueId, uint256 timestamp, bytes32 hash, bool served, bool skipped) {
        Ticket storage ticket = tickets[ticketId];
        exists = bytes(ticket.queueId).length > 0;
        queueId = ticket.queueId;
        timestamp = ticket.timestamp;
        hash = ticket.hash;
        served = ticket.served;
        skipped = ticket.skipped;
    }
}
