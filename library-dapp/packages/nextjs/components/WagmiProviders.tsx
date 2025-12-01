"use client";

import { WagmiConfig, createClient } from "wagmi";
import { JsonRpcProvider } from "ethers";

export const WagmiProviders = ({ children }: { children: React.ReactNode }) => {
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");

  const client = createClient({
    autoConnect: true,
    provider: () => provider,
  });

  return <WagmiConfig client={client}>{children}</WagmiConfig>;
};
