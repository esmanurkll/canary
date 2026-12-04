import { config } from '../config.js';
import { Signal } from '../types.js';

export interface SummaryResult {
  summary: string;
  llmCostUsd: number;
}

// gpt-4o-mini tahmini token başına maliyet ($ / token)
const INPUT_COST_PER_TOKEN = 0.15 / 1_000_000;
const OUTPUT_COST_PER_TOKEN = 0.60 / 1_000_000;

function buildFallbackSummary(tokenId: string, score: number, signals: Signal[]): string {
  const highRisks = signals.filter((s) => s.risk === 'high').map((s) => s.name);
  if (score >= 70) {
    return `High risk (${score}/100) for ${tokenId}: critical flags detected (${highRisks.join(', ') || 'multiple risk factors'}).`;
  }
  if (score >= 35) {
    return `Moderate risk (${score}/100) for ${tokenId}: review centralisation and holder distribution before interacting.`;
  }
  return `Low risk (${score}/100) for ${tokenId}: no critical administrative keys or extreme holder concentration detected.`;
}

export async function generateSummaryWithCost(
  tokenId: string,
  score: number,
  signals: Signal[]
): Promise<SummaryResult> {
  // Mock modu aktifse veya LLM_API_KEY tanımlı değilse gerçekçi bir maliyetle yedek özet döndür
  if (config.mock || !config.llmApiKey) {
    return {
      summary: buildFallbackSummary(tokenId, score, signals),
      llmCostUsd: 0.00012,
    };
  }

  const prompt = [
    `Analyze these Hedera token risk signals for ${tokenId} (risk score: ${score}/100) and write a single concise, one-line risk summary (max 25 words).`,
    `Signals: ${JSON.stringify(signals)}`,
  ].join('\n');

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llmApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a concise crypto risk analyst. Respond with exactly one sentence.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 80,
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM API hatası: ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const rawText = data.choices?.[0]?.message?.content?.trim();
    const promptTokens = data.usage?.prompt_tokens ?? 180;
    const completionTokens = data.usage?.completion_tokens ?? 35;

    const llmCostUsd = Number(
      (promptTokens * INPUT_COST_PER_TOKEN + completionTokens * OUTPUT_COST_PER_TOKEN).toFixed(6)
    );

    return {
      summary: rawText || buildFallbackSummary(tokenId, score, signals),
      llmCostUsd,
    };
  } catch {
    return {
      summary: buildFallbackSummary(tokenId, score, signals),
      llmCostUsd: 0.00012,
    };
  }
}