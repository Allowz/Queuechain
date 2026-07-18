// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Script.sol";
import "../src/QueueManager.sol";

contract DeployScript is Script {
    function run() external {
        vm.startBroadcast();
        new QueueManager();
        vm.stopBroadcast();
    }
}
