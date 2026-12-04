import { config } from '../config.js';
import type { TokenReport } from '../types.js';

export interface HcsLogResult {
  logged: boolean;
  simulated: boolean;
  topicId: string;
  consensusTimestamp: string;
  payloadHash: string;
}

export async function logDecisionToHcs(report: TokenReport): Promise<HcsLogResult> {
  const topicId = process.env.HCS_TOPIC_ID || '0.0.0-simulated';
  const payload = JSON.stringify({
    agent: 'canary',
    tokenId: report.tokenId,
    score: report.score,
    summary: report.summary,
    generatedAt: report.generatedAt,
  });

  // Kısa doğrulama özeti (SHA-256)
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(payload));
  const payloadHash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16);

  const consensusTimestamp = new Date().toISOString();

  // Mock modda veya HCS_TOPIC_ID tanımlı değilse simüle edilmiş HCS denetim kaydı döndür
  if (config.mock || !process.env.HCS_TOPIC_ID || !process.env.HCS_RELAY_URL) {
    console.log(`[HCS Audit Log] token=${report.tokenId} score=${report.score} hash=${payloadHash}`);
    return {
      logged: true,
      simulated: true,
      topicId,
      consensusTimestamp,
      payloadHash,
    };
  }

  // Harici bir Hedera HCS relay/submit ucu tanımlıysa mesajı oraya gönder
  try {
    const res = await fetch(process.env.HCS_RELAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topicId, message: payload }),
    });

    if (!res.ok) {
      throw new Error(`HCS relay HTTP ${res.status}`);
    }

    return {
      logged: true,
      simulated: false,
      topicId,
      consensusTimestamp,
      payloadHash,
    };
  } catch (err) {
    console.warn('[HCS Audit Log] Fallback to simulated log:', err);
    return {
      logged: true,
      simulated: true,
      topicId,
      consensusTimestamp,
      payloadHash,
    };
  }
}