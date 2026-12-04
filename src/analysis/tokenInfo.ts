export interface TokenInfo {
  tokenId: string;
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: string;
  maxSupply: string;
  supplyType: string;
  treasuryAccountId: string;
  hasAdminKey: boolean;
  hasSupplyKey: boolean;
  hasFreezeKey: boolean;
  hasWipeKey: boolean;
  hasPauseKey: boolean;
  createdTimestamp: string;
}

const MIRROR_NODE_BASE_URL =
  process.env.HEDERA_MIRROR_URL || 'https://testnet.mirrornode.hedera.com';

export async function fetchTokenInfo(tokenId: string): Promise<TokenInfo> {
  const url = `${MIRROR_NODE_BASE_URL}/api/v1/tokens/${encodeURIComponent(tokenId)}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Mirror Node token bilgisi alınamadı (${response.status}): ${tokenId}`);
  }

  const data = (await response.json()) as Record<string, any>;

  return {
    tokenId: data.token_id ?? tokenId,
    name: data.name ?? 'Unknown',
    symbol: data.symbol ?? 'UNKNOWN',
    decimals: Number(data.decimals ?? 0),
    totalSupply: String(data.total_supply ?? '0'),
    maxSupply: String(data.max_supply ?? '0'),
    supplyType: data.supply_type ?? 'INFINITE',
    treasuryAccountId: data.treasury_account_id ?? '',
    hasAdminKey: Boolean(data.admin_key),
    hasSupplyKey: Boolean(data.supply_key),
    hasFreezeKey: Boolean(data.freeze_key),
    hasWipeKey: Boolean(data.wipe_key),
    hasPauseKey: Boolean(data.pause_key),
    createdTimestamp: data.created_timestamp ?? '',
  };
}