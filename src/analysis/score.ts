import { Signal } from '../types.js';
import { TokenInfo } from './tokenInfo.js';
import { TopHoldersResult } from './holders.js';

export interface RiskScoreResult {
  score: number;
  signals: Signal[];
}

export function calculateRiskScore(
  tokenInfo: TokenInfo,
  holders: TopHoldersResult
): RiskScoreResult {
  let score = 0;
  const signals: Signal[] = [];

  if (tokenInfo.hasAdminKey) {
    score += 20;
    signals.push({
      name: 'adminKey',
      value: true,
      risk: 'high',
      explanation: 'Admin key is active (+20)',
    });
  }

  if (tokenInfo.hasSupplyKey) {
    score += 20;
    signals.push({
      name: 'supplyKey',
      value: true,
      risk: 'high',
      explanation: 'Supply key is active: unlimited minting possible (+20)',
    });
  }

  if (tokenInfo.hasFreezeKey) {
    score += 15;
    signals.push({
      name: 'freezeKey',
      value: true,
      risk: 'medium',
      explanation: 'Freeze key is active: accounts can be frozen (+15)',
    });
  }

  if (tokenInfo.hasWipeKey) {
    score += 15;
    signals.push({
      name: 'wipeKey',
      value: true,
      risk: 'high',
      explanation: 'Wipe key is active: balances can be wiped (+15)',
    });
  }

  if (tokenInfo.hasPauseKey) {
    score += 15;
    signals.push({
      name: 'pauseKey',
      value: true,
      risk: 'medium',
      explanation: 'Pause key is active: token transfers can be paused (+15)',
    });
  }

  const topShare = holders.top10SharePercent;

  if (topShare >= 80) {
    score += 25;
    signals.push({
      name: 'top10SharePercent',
      value: Number(topShare.toFixed(1)),
      risk: 'high',
      explanation: `Extreme top-10 holder concentration: ${topShare.toFixed(1)}% (+25)`,
    });
  } else if (topShare >= 50) {
    score += 15;
    signals.push({
      name: 'top10SharePercent',
      value: Number(topShare.toFixed(1)),
      risk: 'medium',
      explanation: `High top-10 holder concentration: ${topShare.toFixed(1)}% (+15)`,
    });
  } else if (topShare >= 25) {
    score += 5;
    signals.push({
      name: 'top10SharePercent',
      value: Number(topShare.toFixed(1)),
      risk: 'low',
      explanation: `Moderate top-10 holder concentration: ${topShare.toFixed(1)}% (+5)`,
    });
  }

  if (signals.length === 0) {
    signals.push({
      name: 'cleanToken',
      value: true,
      risk: 'low',
      explanation: 'No centralized control keys or high holder concentration detected',
    });
  }

  return {
    score: Math.min(100, score),
    signals,
  };
}