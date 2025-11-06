// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title OracleMarket
 * @notice Prediction market with fast oracle resolution and dispute mechanism
 * @dev Markets are resolved by oracle, disputes require 100 USDC stake, 30min voting, 2% fee
 */
contract OracleMarket is Ownable, ReentrancyGuard {

    // ============ State Variables ============

    IERC20 public immutable usdc;
    address public oracle;
    uint256 public marketCount;
    uint256 public constant DISPUTE_STAKE = 100 * 10**6; // 100 USDC (6 decimals)
    uint256 public constant VOTING_PERIOD = 30 minutes;
    uint256 public constant FEE_PERCENTAGE = 2; // 2% fee
    uint256 public constant FEE_DENOMINATOR = 100;

    // ============ Structs ============

    struct Market {
        uint256 id;
        string question;
        uint256 resolutionTime;
        uint256 yesPool;
        uint256 noPool;
        bool resolved;
        bool outcome;
        uint256 resolvedAt;
        address creator;
    }

    struct Dispute {
        uint256 id;
        uint256 marketId;
        address disputer;
        bool proposedOutcome;
        uint256 createdAt;
        uint256 votingEndsAt;
        bool resolved;
        bool finalOutcome;
        uint256 yesVotes;
        uint256 noVotes;
        mapping(address => bool) hasVoted;
        mapping(address => bool) voteChoice;
        mapping(address => uint256) voterStakes;
    }

    // ============ Storage ============

    mapping(uint256 => Market) public markets;
    mapping(uint256 => Dispute) public disputes;
    mapping(uint256 => uint256) public marketToDispute; // marketId => disputeId
    uint256 public disputeCount;

    // ============ Events ============

    event MarketCreated(
        uint256 indexed marketId,
        string question,
        uint256 resolutionTime,
        address creator
    );

    event MarketResolved(
        uint256 indexed marketId,
        bool outcome,
        uint256 resolvedAt
    );

    event DisputeCreated(
        uint256 indexed disputeId,
        uint256 indexed marketId,
        address disputer,
        bool proposedOutcome
    );

    event VoteCast(
        uint256 indexed disputeId,
        address voter,
        bool vote,
        uint256 stake
    );

    event DisputeResolved(
        uint256 indexed disputeId,
        bool finalOutcome,
        uint256 totalYesVotes,
        uint256 totalNoVotes
    );

    event PoolsUpdated(
        uint256 indexed marketId,
        uint256 yesPool,
        uint256 noPool
    );

    // ============ Constructor ============

    constructor(address _usdc, address _oracle) Ownable(msg.sender) {
        require(_usdc != address(0), "Invalid USDC address");
        require(_oracle != address(0), "Invalid oracle address");
        usdc = IERC20(_usdc);
        oracle = _oracle;
    }

    // ============ Market Functions ============

    /**
     * @notice Create a new prediction market
     * @param question The question to be resolved
     * @param resolutionTime Unix timestamp when market can be resolved
     * @return marketId The ID of the created market
     */
    function createMarket(
        string calldata question,
        uint256 resolutionTime
    ) external returns (uint256) {
        require(bytes(question).length > 0, "Question cannot be empty");
        require(resolutionTime > block.timestamp, "Resolution time must be in future");

        uint256 marketId = marketCount++;

        Market storage market = markets[marketId];
        market.id = marketId;
        market.question = question;
        market.resolutionTime = resolutionTime;
        market.creator = msg.sender;

        emit MarketCreated(marketId, question, resolutionTime, msg.sender);

        return marketId;
    }

    /**
     * @notice Add liquidity to a market (for demo purposes)
     * @param marketId The market to add liquidity to
     * @param yesAmount Amount to add to YES pool
     * @param noAmount Amount to add to NO pool
     */
    function addLiquidity(
        uint256 marketId,
        uint256 yesAmount,
        uint256 noAmount
    ) external nonReentrant {
        require(marketId < marketCount, "Market does not exist");
        Market storage market = markets[marketId];
        require(!market.resolved, "Market already resolved");

        uint256 totalAmount = yesAmount + noAmount;
        require(totalAmount > 0, "Must add some liquidity");

        require(
            usdc.transferFrom(msg.sender, address(this), totalAmount),
            "Transfer failed"
        );

        market.yesPool += yesAmount;
        market.noPool += noAmount;

        emit PoolsUpdated(marketId, market.yesPool, market.noPool);
    }

    /**
     * @notice Resolve a market (oracle only)
     * @param marketId The market to resolve
     * @param outcome True for YES, false for NO
     */
    function resolveMarket(uint256 marketId, bool outcome) external {
        require(msg.sender == oracle, "Only oracle can resolve");
        require(marketId < marketCount, "Market does not exist");

        Market storage market = markets[marketId];
        require(!market.resolved, "Market already resolved");
        require(block.timestamp >= market.resolutionTime, "Too early to resolve");

        market.resolved = true;
        market.outcome = outcome;
        market.resolvedAt = block.timestamp;

        emit MarketResolved(marketId, outcome, block.timestamp);
    }

    // ============ Dispute Functions ============

    /**
     * @notice Create a dispute for a resolved market
     * @param marketId The market to dispute
     * @param proposedOutcome The outcome the disputer believes is correct
     */
    function createDispute(
        uint256 marketId,
        bool proposedOutcome
    ) external nonReentrant returns (uint256) {
        require(marketId < marketCount, "Market does not exist");

        Market storage market = markets[marketId];
        require(market.resolved, "Market not resolved yet");
        require(block.timestamp <= market.resolvedAt + 24 hours, "Dispute period ended");
        require(marketToDispute[marketId] == 0, "Dispute already exists");
        require(market.outcome != proposedOutcome, "Outcome matches resolution");

        // Transfer dispute stake
        require(
            usdc.transferFrom(msg.sender, address(this), DISPUTE_STAKE),
            "Stake transfer failed"
        );

        uint256 disputeId = ++disputeCount;
        Dispute storage dispute = disputes[disputeId];

        dispute.id = disputeId;
        dispute.marketId = marketId;
        dispute.disputer = msg.sender;
        dispute.proposedOutcome = proposedOutcome;
        dispute.createdAt = block.timestamp;
        dispute.votingEndsAt = block.timestamp + VOTING_PERIOD;

        marketToDispute[marketId] = disputeId;

        emit DisputeCreated(disputeId, marketId, msg.sender, proposedOutcome);

        return disputeId;
    }

    /**
     * @notice Vote on a dispute
     * @param disputeId The dispute to vote on
     * @param vote True to support proposed outcome, false to support original
     * @param stakeAmount Amount of USDC to stake on this vote
     */
    function voteOnDispute(
        uint256 disputeId,
        bool vote,
        uint256 stakeAmount
    ) external nonReentrant {
        require(disputeId > 0 && disputeId <= disputeCount, "Dispute does not exist");

        Dispute storage dispute = disputes[disputeId];
        require(!dispute.resolved, "Dispute already resolved");
        require(block.timestamp < dispute.votingEndsAt, "Voting period ended");
        require(!dispute.hasVoted[msg.sender], "Already voted");
        require(stakeAmount > 0, "Must stake some amount");

        // Transfer vote stake
        require(
            usdc.transferFrom(msg.sender, address(this), stakeAmount),
            "Stake transfer failed"
        );

        dispute.hasVoted[msg.sender] = true;
        dispute.voteChoice[msg.sender] = vote;
        dispute.voterStakes[msg.sender] = stakeAmount;

        if (vote) {
            dispute.yesVotes += stakeAmount;
        } else {
            dispute.noVotes += stakeAmount;
        }

        emit VoteCast(disputeId, msg.sender, vote, stakeAmount);
    }

    /**
     * @notice Resolve a dispute after voting period
     * @param disputeId The dispute to resolve
     */
    function resolveDispute(uint256 disputeId) external nonReentrant {
        require(disputeId > 0 && disputeId <= disputeCount, "Dispute does not exist");

        Dispute storage dispute = disputes[disputeId];
        require(!dispute.resolved, "Dispute already resolved");
        require(block.timestamp >= dispute.votingEndsAt, "Voting period not ended");

        dispute.resolved = true;

        // Determine outcome based on votes
        bool winningOutcome = dispute.yesVotes > dispute.noVotes;
        dispute.finalOutcome = winningOutcome;

        // Update market outcome if dispute wins
        if (winningOutcome) {
            Market storage market = markets[dispute.marketId];
            market.outcome = dispute.proposedOutcome;
        }

        // Calculate total winning and losing stakes
        uint256 winningStake = winningOutcome ? dispute.yesVotes : dispute.noVotes;
        uint256 losingStake = winningOutcome ? dispute.noVotes : dispute.yesVotes;
        uint256 disputerStake = DISPUTE_STAKE;

        // Distribute stakes (winners get their stake back + proportional share of losing stakes)
        uint256 totalPool = winningStake + losingStake + disputerStake;

        if (winningOutcome) {
            // Disputer wins - gets their stake back + share of losing pool
            uint256 disputerReward = disputerStake + (losingStake * disputerStake) / totalPool;
            require(usdc.transfer(dispute.disputer, disputerReward), "Disputer reward failed");
        } else {
            // Disputer loses - stake goes to winners
            losingStake += disputerStake;
        }

        emit DisputeResolved(disputeId, dispute.finalOutcome, dispute.yesVotes, dispute.noVotes);
    }

    /**
     * @notice Claim winnings from a resolved dispute
     * @param disputeId The dispute to claim from
     */
    function claimDisputeWinnings(uint256 disputeId) external nonReentrant {
        require(disputeId > 0 && disputeId <= disputeCount, "Dispute does not exist");

        Dispute storage dispute = disputes[disputeId];
        require(dispute.resolved, "Dispute not resolved");
        require(dispute.hasVoted[msg.sender], "Did not vote");

        bool voterChoice = dispute.voteChoice[msg.sender];
        uint256 voterStake = dispute.voterStakes[msg.sender];

        require(voterStake > 0, "Already claimed");
        require(voterChoice == dispute.finalOutcome, "Lost the vote");

        // Calculate reward
        uint256 winningStake = dispute.finalOutcome ? dispute.yesVotes : dispute.noVotes;
        uint256 losingStake = dispute.finalOutcome ? dispute.noVotes : dispute.yesVotes;

        if (!dispute.finalOutcome) {
            losingStake += DISPUTE_STAKE; // Add disputer's stake to losing pool
        }

        uint256 reward = voterStake + (losingStake * voterStake) / winningStake;

        // Mark as claimed
        dispute.voterStakes[msg.sender] = 0;

        require(usdc.transfer(msg.sender, reward), "Reward transfer failed");
    }

    // ============ Admin Functions ============

    /**
     * @notice Update oracle address
     * @param newOracle New oracle address
     */
    function setOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "Invalid oracle address");
        oracle = newOracle;
    }

    // ============ View Functions ============

    /**
     * @notice Get market details
     * @param marketId The market ID
     */
    function getMarket(uint256 marketId) external view returns (
        uint256 id,
        string memory question,
        uint256 resolutionTime,
        uint256 yesPool,
        uint256 noPool,
        bool resolved,
        bool outcome,
        uint256 resolvedAt,
        address creator
    ) {
        require(marketId < marketCount, "Market does not exist");
        Market storage market = markets[marketId];

        return (
            market.id,
            market.question,
            market.resolutionTime,
            market.yesPool,
            market.noPool,
            market.resolved,
            market.outcome,
            market.resolvedAt,
            market.creator
        );
    }

    /**
     * @notice Get dispute details
     * @param disputeId The dispute ID
     */
    function getDispute(uint256 disputeId) external view returns (
        uint256 id,
        uint256 marketId,
        address disputer,
        bool proposedOutcome,
        uint256 createdAt,
        uint256 votingEndsAt,
        bool resolved,
        bool finalOutcome,
        uint256 yesVotes,
        uint256 noVotes
    ) {
        require(disputeId > 0 && disputeId <= disputeCount, "Dispute does not exist");
        Dispute storage dispute = disputes[disputeId];

        return (
            dispute.id,
            dispute.marketId,
            dispute.disputer,
            dispute.proposedOutcome,
            dispute.createdAt,
            dispute.votingEndsAt,
            dispute.resolved,
            dispute.finalOutcome,
            dispute.yesVotes,
            dispute.noVotes
        );
    }

    /**
     * @notice Check if address has voted on a dispute
     */
    function hasVoted(uint256 disputeId, address voter) external view returns (bool) {
        return disputes[disputeId].hasVoted[voter];
    }

    /**
     * @notice Get voter's choice and stake
     */
    function getVoterInfo(uint256 disputeId, address voter) external view returns (
        bool hasVotedOn,
        bool voteChoice,
        uint256 stake
    ) {
        Dispute storage dispute = disputes[disputeId];
        return (
            dispute.hasVoted[voter],
            dispute.voteChoice[voter],
            dispute.voterStakes[voter]
        );
    }
}
