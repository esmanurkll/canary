
import { Signal } from '../types.js';
import { TokenInfo } from './tokenInfo.js';
import { TopHoldersResult } from './holders.js';

export interface ScoreResult {
  score: number;
  signals: Signal[];
}

export function calculateRiskScore(
  tokenInfo: TokenInfo,
  holdersResult: TopHoldersResult
): ScoreResult {
  const signals: Signal[] = [];
  let rawScore = 0;

  // 1. Admin Key Kontrolü
  signals.push({
    name: 'admin_key',
    value: tokenInfo.hasAdminKey,
    risk: tokenInfo.hasAdminKey ? 'high' : 'low',
    explanation: tokenInfo.hasAdminKey
      ? 'Active Admin Key allows token properties to be modified.'
      : 'No Admin Key present; token configuration is immutable.',
  });
  if (tokenInfo.hasAdminKey) rawScore += 20;

  // 2. Supply Key Kontrolü
  signals.push({
    name: 'supply_key',
    value: tokenInfo.hasSupplyKey,
    risk: tokenInfo.hasSupplyKey ? 'high' : 'low',
    explanation: tokenInfo.hasSupplyKey
      ? 'Active Supply Key allows unlimited new tokens to be minted.'
      : 'No Supply Key present; token supply cannot be inflated.',
  });
  if (tokenInfo.hasSupplyKey) rawScore += 20;

  // 3. Freeze Key Kontrolü
  signals.push({
    name: 'freeze_key',
    value: tokenInfo.hasFreezeKey,
    risk: tokenInfo.hasFreezeKey ? 'medium' : 'low',
    explanation: tokenInfo.hasFreezeKey
      ? 'Active Freeze Key allows holder accounts to be frozen.'
      : 'No Freeze Key present.',
  });
  if (tokenInfo.hasFreezeKey) rawScore += 10;

  // 4. Wipe Key Kontrolü
  signals.push({
    name: 'wipe_key',
    value: tokenInfo.hasWipeKey,
    risk: tokenInfo.hasWipeKey ? 'high' : 'low',
    explanation: tokenInfo.hasWipeKey
      ? 'Active Wipe Key allows balances to be burned from user accounts.'
      : 'No Wipe Key present.',
  });
  if (tokenInfo.hasWipeKey) rawScore += 15;

  // 5. İlk 10 Cüzdan Yoğunluğu
  const share = holdersResult.top10SharePercent;
  const holderRisk = share >= 80 ? 'high' : share >= 50 ? 'medium' : 'low';
  signals.push({
    name: 'top_10_holders_percent',
    value: share,
    risk: holderRisk,
    explanation: `Top 10 wallets hold ${share.toFixed(2)}% of the total supply.`,
  });
  if (share >= 80) rawScore += 30;
  else if (share >= 50) rawScore += 15;

  // 6. Sıfır Arz Kontrolü
  const isZeroSupply = BigInt(tokenInfo.totalSupply || '0') === 0n;
  signals.push({
    name: 'zero_supply',
    value: isZeroSupply,
    risk: isZeroSupply ? 'medium' : 'low',
    explanation: isZeroSupply
      ? 'Token has zero total supply.'
      : `Token has active supply of ${tokenInfo.totalSupply}.`,
  });
  if (isZeroSupply) rawScore += 15;

  const score = Math.min(100, Math.max(0, rawScore));

  return {
    score,
    signals,
  };
}