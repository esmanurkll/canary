export interface MockTokenData {
  tokenId: string;
  name: string;
  symbol: string;
  totalSupply: string;
  decimals: number;
  adminKey: boolean;
  supplyKey: boolean;
  freezeKey: boolean;
  wipeKey: boolean;
  pauseKey: boolean;
  topHolderShare: number;
}

export const MOCK_TOKENS: Record<string, MockTokenData> = {
  "0.0.1001": {
    tokenId: "0.0.1001",
    name: "Safe Hedera Stable",
    symbol: "SHS",
    totalSupply: "100000000",
    decimals: 6,
    adminKey: false,
    supplyKey: false,
    freezeKey: false,
    wipeKey: false,
    pauseKey: false,
    topHolderShare: 12,
  },
  "0.0.6666": {
    tokenId: "0.0.6666",
    name: "RugPull Inu",
    symbol: "RUG",
    totalSupply: "999999999999",
    decimals: 8,
    adminKey: true,
    supplyKey: true,
    freezeKey: true,
    wipeKey: true,
    pauseKey: true,
    topHolderShare: 88,
  },
  "0.0.4242": {
    tokenId: "0.0.4242",
    name: "Medium Risk DeFi",
    symbol: "MRD",
    totalSupply: "50000000",
    decimals: 8,
    adminKey: true,
    supplyKey: false,
    freezeKey: false,
    wipeKey: false,
    pauseKey: true,
    topHolderShare: 34,
  },
};

export function getMockToken(tokenId: string): MockTokenData {
  return (
    MOCK_TOKENS[tokenId] ?? {
      tokenId,
      name: `Demo Token (${tokenId})`,
      symbol: "DEMO",
      totalSupply: "10000000",
      decimals: 8,
      adminKey: true,
      supplyKey: false,
      freezeKey: false,
      wipeKey: false,
      pauseKey: false,
      topHolderShare: 25,
    }
  );
}