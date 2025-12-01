import { defineConfig } from "@wagmi/cli";
import { hardhat } from "@wagmi/cli/plugins";

export default defineConfig({
  out: "generated/deployedContracts.ts",
  plugins: [
    hardhat({
      project: "../hardhat", // в wagmi путь идёт от nextjs
      deployments: {
        localhost: ["YourContract"],
      },
    }),
  ],
});
