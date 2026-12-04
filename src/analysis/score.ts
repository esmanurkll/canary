import { TokenInfo } from './tokenInfo.js';
import { TopHoldersResult } from './holders.js';

export interface RiskSignal {
  code: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  points: number;
}

export interface ScoreResult {
  score: number; // 0 (en güvenli) - 100 (en yüksek risk)
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  signals: RiskSignal[];
}

export function calculateRiskScore(
  tokenInfo: TokenInfo,
  holdersResult: TopHoldersResult
): ScoreResult {
  const signals: RiskSignal[] = [];
  let rawScore = 0;

  // 1. Yönetim Anahtarı (Admin Key) Kontrolü
  if (tokenInfo.hasAdminKey) {
    const pts = 20;
    rawScore += pts;
    signals.push({
      code: 'ADMIN_KEY_PRESENT',
      severity: 'high',
      message: 'Token üzerinde aktif Admin Key bulunuyor (ayarlar sonradan değiştirilebilir).',
      points: pts,
    });
  }

  // 2. Arz Basma Anahtarı (Supply Key / Sınırsız Mint Riski)
  if (tokenInfo.hasSupplyKey) {
    const pts = 20;
    rawScore += pts;
    signals.push({
      code: 'SUPPLY_KEY_PRESENT',
      severity: 'high',
      message: 'Token üzerinde Supply Key aktif (ekip dilediği zaman yeni token basabilir).',
      points: pts,
    });
  }

  // 3. Hesap Dondurma (Freeze Key) Kontrolü
  if (tokenInfo.hasFreezeKey) {
    const pts = 10;
    rawScore += pts;
    signals.push({
      code: 'FREEZE_KEY_PRESENT',
      severity: 'medium',
      message: 'Freeze Key aktif (kullanıcı cüzdanları dondurulabilir).',
      points: pts,
    });
  }

  // 4. Token Silme (Wipe Key) Kontrolü
  if (tokenInfo.hasWipeKey) {
    const pts = 15;
    rawScore += pts;
    signals.push({
      code: 'WIPE_KEY_PRESENT',
      severity: 'high',
      message: 'Wipe Key aktif (cüzdanlardaki bakiyeler silinebilir).',
      points: pts,
    });
  }

  // 5. En Büyük 10 Cüzdan Yoğunluğu (Top 10 Holders Share)
  const share = holdersResult.top10SharePercent;
  if (share >= 80) {
    const pts = 30;
    rawScore += pts;
    signals.push({
      code: 'EXTREME_WHALE_CONCENTRATION',
      severity: 'high',
      message: `En büyük 10 cüzdan toplam arzın %${share.toFixed(2)} kadarını tutuyor.`,
      points: pts,
    });
  } else if (share >= 50) {
    const pts = 15;
    rawScore += pts;
    signals.push({
      code: 'HIGH_WHALE_CONCENTRATION',
      severity: 'medium',
      message: `En büyük 10 cüzdan toplam arzın %${share.toFixed(2)} kadarını tutuyor.`,
      points: pts,
    });
  }

  // 6. Sıfır Arz Kontrolü
  if (BigInt(tokenInfo.totalSupply || '0') === 0n) {
    const pts = 15;
    rawScore += pts;
    signals.push({
      code: 'ZERO_SUPPLY',
      severity: 'medium',
      message: 'Token toplam arzı 0 görünüyor.',
      points: pts,
    });
  }

  const score = Math.min(100, Math.max(0, rawScore));

  let riskLevel: ScoreResult['riskLevel'] = 'LOW';
  if (score >= 75) {
    riskLevel = 'CRITICAL';
  } else if (score >= 50) {
    riskLevel = 'HIGH';
  } else if (score >= 25) {
    riskLevel = 'MEDIUM';
  }

  return {
    score,
    riskLevel,
    signals,
  };
}