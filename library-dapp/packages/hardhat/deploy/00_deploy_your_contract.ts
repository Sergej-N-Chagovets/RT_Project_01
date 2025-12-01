import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts } = hre;
  const { deploy } = deployments;
  const { deployer } = await getNamedAccounts();

  console.log("Deploying Library contract with deployer:", deployer);

  const result = await deploy("YourContract", {
    from: deployer,
    args: [], // constructor no args
    log: true,
    deterministicDeployment: false,
  });

  console.log("YourContract deployed to:", result.address);
};

export default func;
func.tags = ["YourContract"];
