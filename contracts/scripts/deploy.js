const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🚀 Starting OracleRush deployment to BNB Testnet...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "BNB\n");

  // Deploy MockUSDC
  console.log("📝 Deploying MockUSDC...");
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const usdc = await MockUSDC.deploy();
  await usdc.waitForDeployment();
  const usdcAddress = await usdc.getAddress();
  console.log("✅ MockUSDC deployed to:", usdcAddress);

  // Deploy OracleMarket
  console.log("\n📝 Deploying OracleMarket...");
  const oracleAddress = deployer.address; // For demo, deployer is oracle

  const OracleMarket = await hre.ethers.getContractFactory("OracleMarket");
  const market = await OracleMarket.deploy(usdcAddress, oracleAddress);
  await market.waitForDeployment();
  const marketAddress = await market.getAddress();
  console.log("✅ OracleMarket deployed to:", marketAddress);
  console.log("   Oracle address:", oracleAddress);

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId,
    deployer: deployer.address,
    contracts: {
      MockUSDC: usdcAddress,
      OracleMarket: marketAddress
    },
    oracle: oracleAddress,
    timestamp: new Date().toISOString()
  };

  console.log("\n📄 Deployment Summary:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Write to file
  const deploymentPath = `./deployments/${hre.network.name}.json`;

  // Create deployments directory if it doesn't exist
  if (!fs.existsSync("./deployments")) {
    fs.mkdirSync("./deployments");
  }

  fs.writeFileSync(
    deploymentPath,
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\n✅ Deployment info saved to:", deploymentPath);

  // Verify instructions
  if (hre.network.name === "bscTestnet") {
    console.log("\n📌 To verify contracts on BscScan:");
    console.log(`npx hardhat verify --network bscTestnet ${usdcAddress}`);
    console.log(`npx hardhat verify --network bscTestnet ${marketAddress} ${usdcAddress} ${oracleAddress}`);
  }

  console.log("\n🎉 Deployment complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
