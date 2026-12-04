export interface HolderBalance {
  accountId: string;
  balance: string;
  percentage: number;
}

export interface TopHoldersResult {
  top10SharePercent: number;
  topHolders: HolderBalance[];
}

const MIRROR_NODE_BASE_URL =
  process.env.HEDERA_MIRROR_URL || 'https://testnet.mirrornode.hedera.com';

export async function calculateTopHolderShare(
  tokenId: string,
  totalSupply: string
): Promise<TopHoldersResult> {
  const url = `${MIRROR_NODE_BASE_URL}/api/v1/tokens/${encodeURIComponent(
    tokenId
  )}/balances?limit=100&order=desc`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Mirror Node bakiye bilgisi alınamadı (${response.status}): ${tokenId}`);
  }

  const data = (await response.json()) as {
    balances?: Array<{ account: string; balance: number | string }>;
  };

  const balances = data.balances ?? [];
  const totalSupplyBigInt = BigInt(totalSupply || '0');

  if (totalSupplyBigInt === 0n || balances.length === 0) {
    return {
      top10SharePercent: 0,
      topHolders: [],
    };
  }

  const sortedTop10 = [...balances]
    .sort((a, b) => {
      const balA = BigInt(a.balance);
      const balB = BigInt(b.balance);
      return balB > balA ? 1 : balB < balA ? -1 : 0;
    })
    .slice(0, 10);

  let top10Sum = 0n;

  const topHolders: HolderBalance[] = sortedTop10.map((item) => {
    const bal = BigInt(item.balance);
    top10Sum += bal;
    const pct = Number((bal * 10000n) / totalSupplyBigInt) / 100;

    return {
      accountId: item.account,
      balance: bal.toString(),
      percentage: pct,
    };
  });

  const top10SharePercent =
    Number((top10Sum * 10000n) / totalSupplyBigInt) / 100;

  return {
    top10SharePercent,
    topHolders,
  };
}