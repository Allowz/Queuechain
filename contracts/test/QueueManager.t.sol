// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/QueueManager.sol";

contract QueueManagerTest is Test {
    QueueManager public manager;
    address public owner;
    address public nonOwner;

    function setUp() public {
        owner = address(this);
        nonOwner = address(0x1);
        manager = new QueueManager();
    }

    function test_CreateTicketProof() public {
        string memory queueId = "queue1";
        bytes32 hash = keccak256("test");

        uint256 ticketId = manager.createTicketProof(queueId, hash);

        assertEq(ticketId, 0, "First ticket should have ID 0");

        (bool exists, string memory qId, uint256 timestamp, bytes32 h, bool served, bool skipped) = manager.verifyTicket(ticketId);
        assertTrue(exists, "Ticket should exist");
        assertEq(qId, queueId, "Queue ID should match");
        assertEq(h, hash, "Hash should match");
        assertEq(timestamp, block.timestamp, "Timestamp should match");
        assertFalse(served, "Should not be served");
        assertFalse(skipped, "Should not be skipped");
    }

    function test_MarkTicketServed() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));

        vm.expectEmit(true, true, false, true);
        emit QueueManager.TicketServed(ticketId, block.timestamp);

        manager.markTicketServed(ticketId);

        (,,, bool served,) = _getServedSkipped(ticketId);
        assertTrue(served, "Ticket should be marked as served");
    }

    function test_MarkTicketSkipped() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));

        vm.expectEmit(true, true, false, true);
        emit QueueManager.TicketSkipped(ticketId, block.timestamp);

        manager.markTicketSkipped(ticketId);

        (,,, bool served, bool skipped) = _getFullVerify(ticketId);
        assertFalse(served, "Should not be served");
        assertTrue(skipped, "Should be skipped");
    }

    function test_RevertDoubleServe() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));
        manager.markTicketServed(ticketId);

        vm.expectRevert(abi.encodeWithSelector(QueueManager.TicketAlreadyServed.selector, ticketId));
        manager.markTicketServed(ticketId);
    }

    function test_RevertDoubleSkip() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));
        manager.markTicketSkipped(ticketId);

        vm.expectRevert(abi.encodeWithSelector(QueueManager.TicketAlreadySkipped.selector, ticketId));
        manager.markTicketSkipped(ticketId);
    }

    function test_RevertServeSkipped() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));
        manager.markTicketSkipped(ticketId);

        vm.expectRevert(abi.encodeWithSelector(QueueManager.TicketAlreadySkipped.selector, ticketId));
        manager.markTicketServed(ticketId);
    }

    function test_RevertSkipServed() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));
        manager.markTicketServed(ticketId);

        vm.expectRevert(abi.encodeWithSelector(QueueManager.TicketAlreadyServed.selector, ticketId));
        manager.markTicketSkipped(ticketId);
    }

    function test_RevertNonExistentTicket() public {
        vm.expectRevert(abi.encodeWithSelector(QueueManager.TicketDoesNotExist.selector, 999));
        manager.markTicketServed(999);
    }

    function test_RevertNonOwnerCannotServe() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));

        vm.prank(nonOwner);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, nonOwner));
        manager.markTicketServed(ticketId);
    }

    function test_RevertNonOwnerCannotSkip() public {
        uint256 ticketId = manager.createTicketProof("queue1", keccak256("test"));

        vm.prank(nonOwner);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, nonOwner));
        manager.markTicketSkipped(ticketId);
    }

    function test_VerifyReturnsCorrectData() public {
        string memory queueId = "my-queue";
        bytes32 hash = keccak256("data");
        uint256 ticketId = manager.createTicketProof(queueId, hash);

        (bool exists, string memory qId, uint256 timestamp, bytes32 h, bool served, bool skipped) = manager.verifyTicket(ticketId);

        assertTrue(exists);
        assertEq(qId, queueId);
        assertEq(timestamp, block.timestamp);
        assertEq(h, hash);
        assertFalse(served);
        assertFalse(skipped);
    }

    function test_VerifyNonExistent() public {
        (bool exists,,,,,) = manager.verifyTicket(42);
        assertFalse(exists, "Non-existent ticket should return exists=false");
    }

    function test_SequentialTicketIds() public {
        uint256 id1 = manager.createTicketProof("a", keccak256("1"));
        uint256 id2 = manager.createTicketProof("b", keccak256("2"));
        uint256 id3 = manager.createTicketProof("c", keccak256("3"));

        assertEq(id1, 0, "First ID should be 0");
        assertEq(id2, 1, "Second ID should be 1");
        assertEq(id3, 2, "Third ID should be 2");
    }

    function _getServedSkipped(uint256 ticketId) private view returns (bool, bool, bool, bool, bool) {
        (bool exists,,, , bool served, bool skipped) = manager.verifyTicket(ticketId);
        return (exists, true, true, served, skipped);
    }

    function _getFullVerify(uint256 ticketId) private view returns (bool, string memory, uint256, bool, bool) {
        (bool exists, string memory qId, uint256 ts, bytes32 h, bool served, bool skipped) = manager.verifyTicket(ticketId);
        return (exists, qId, ts, served, skipped);
    }
}
