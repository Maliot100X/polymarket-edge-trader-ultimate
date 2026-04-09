// ==========================================
// Edge Trader Bot - Market Resolver (Gamma API)
// ==========================================

import { MarketInfo, BestBet } from './types';
import { getConfig, addLog } from './store';

// Resolve market ID to full market info
export async function resolveMarket(marketIdOrSlug: string): Promise<MarketInfo | null> {
  const config = await getConfig();

  try {
    // Try as market ID first
    let response = await fetch(`${config.gammaApiUrl}/markets/${marketIdOrSlug}`);

    if (!response.ok) {
      // Try as slug
      response = await fetch(
        `${config.gammaApiUrl}/events?slug=${encodeURIComponent(marketIdOrSlug)}&active=true`
      );

      if (response.ok) {
        const data = await response.json();
        if (data.markets && data.markets.length > 0) {
          return normalizeMarket(data.markets[0]);
        }
      }

      await addLog('WARN', 'Market not found', { marketIdOrSlug });
      return null;
    }

    const data = await response.json();
    return normalizeMarket(data);
  } catch (error) {
    await addLog('ERROR', 'Failed to resolve market', {
      marketIdOrSlug,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

// Resolve multiple markets
export async function resolveMarkets(marketIds: string[]): Promise<MarketInfo[]> {
  const markets: MarketInfo[] = [];
  for (const id of marketIds) {
    const market = await resolveMarket(id);
    if (market) {
      markets.push(market);
    }
    // Small delay to avoid rate limiting
    await sleep(100);
  }
  return markets;
}

// Normalize market data from Gamma API
function normalizeMarket(data: Record<string, unknown>): MarketInfo {
  const outcomes = (data.outcomes as string[]) || ['YES', 'NO'];
  const outcomePrices = (data.outcomePrices as number[]) ||
    (data.prices as number[]) || [0.5, 0.5];

  return {
    id: (data.id || data.marketId || data._id || '') as string,
    slug: (data.slug || data.marketSlug || '') as string,
    question: (data.question || data.title || data.description || '') as string,
    description: (data.description || data.summary || data.details) as string | undefined,
    active: data.active !== false && data.closed !== true,
    closed: data.closed === true || data.resolved === true,
    outcomes,
    outcomePrices,
  };
}

// Fetch best bets from Truth Machine API
export async function fetchBestBets(): Promise<BestBet[]> {
  const config = await getConfig();

  try {
    const response = await fetch(config.truthMachineApiUrl, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const bets: BestBet[] = [];

    // Handle different response formats
    if (Array.isArray(data)) {
      for (const item of data) {
        const bet = normalizeBestBet(item);
        if (bet) bets.push(bet);
      }
    } else if (data.bets && Array.isArray(data.bets)) {
      for (const item of data.bets) {
        const bet = normalizeBestBet(item);
        if (bet) bets.push(bet);
      }
    } else if (data.marketId) {
      // Single bet object
      const bet = normalizeBestBet(data);
      if (bet) bets.push(bet);
    }

    await addLog('INFO', 'Fetched best bets', { count: bets.length });
    return bets;
  } catch (error) {
    await addLog('ERROR', 'Failed to fetch best bets', {
      url: config.truthMachineApiUrl,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

// Normalize best bet from API
function normalizeBestBet(data: Record<string, unknown>): BestBet | null {
  const marketId = (data.marketId || data.market_id || data.id || data.token_id) as string;
  if (!marketId) return null;

  const side = (data.side || data.outcome || 'YES') as 'YES' | 'NO';
  const edge = parseFloat((data.edge || data.expected_edge || data.ev || 0) as string);
  const fillPrice = parseFloat(
    (data.fillPrice || data.fill_price || data.price || data.current_price || 0.5) as string
  );
  const confidence = (data.confidence || 'MEDIUM') as 'HIGH' | 'MEDIUM' | 'LOW';

  // Calculate target price using capture ratio logic
  const captureRatio = 0.6; // Default, should come from config
  const targetPrice = Math.min(fillPrice + edge * captureRatio, 0.99);

  return {
    marketId,
    outcome: (data.outcome || data.outcomeName || side) as string,
    side,
    edge,
    fillPrice,
    targetPrice,
    confidence,
    source: (data.source || data.origin || 'truthmachine') as string,
    timestamp: (data.timestamp || new Date().toISOString()) as string,
    aiRationale: (data.aiRationale || data.rationale || data.reasoning) as string | undefined,
  };
}

// Filter bets by criteria
export async function filterBets(bets: BestBet[]): Promise<BestBet[]> {
  const config = await getConfig();

  return bets.filter((bet) => {
    // Filter by edge range
    if (bet.edge < config.minEdge || bet.edge > config.maxEdge) {
      return false;
    }

    // Filter by confidence
    if (config.onlyHighConfidence && bet.confidence !== 'HIGH') {
      return false;
    }

    // Filter by valid price
    if (bet.fillPrice <= 0 || bet.fillPrice >= 1) {
      return false;
    }

    // Filter by valid target
    if (bet.targetPrice <= bet.fillPrice) {
      return false;
    }

    return true;
  });
}

// Get current market odds
export async function getCurrentOdds(marketId: string): Promise<{
  yes: number;
  no: number;
} | null> {
  const market = await resolveMarket(marketId);
  if (!market || !market.outcomePrices) {
    return null;
  }

  return {
    yes: market.outcomePrices[0] || 0.5,
    no: market.outcomePrices[1] || 0.5,
  };
}

// Check if market is still active and tradeable
export async function isMarketTradeable(marketId: string): Promise<boolean> {
  const market = await resolveMarket(marketId);
  if (!market) return false;

  // Check if closed or inactive
  if (market.closed || !market.active) {
    return false;
  }

  return true;
}

// Get market outcomes for display
export function formatMarketDisplay(market: MarketInfo): string {
  return `${market.question} (${market.outcomes.join('/')})`;
}

// Sleep helper
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Calculate position size based on edge and confidence
export function calculatePositionSize(
  edge: number,
  confidence: 'HIGH' | 'MEDIUM' | 'LOW',
  baseSize: number
): number {
  const confidenceMultiplier = {
    HIGH: 1.0,
    MEDIUM: 0.7,
    LOW: 0.4,
  };

  // Kelly criterion-inspired sizing
  const edgeMultiplier = Math.min(edge * 10, 2.0); // Cap at 2x
  const confidenceMult = confidenceMultiplier[confidence];

  return Math.round(baseSize * edgeMultiplier * confidenceMult);
}

// Validate bet before execution
export async function validateBet(bet: BestBet): Promise<{
  valid: boolean;
  reason?: string;
}> {
  const config = await getConfig();

  // Check market is tradeable
  const tradeable = await isMarketTradeable(bet.marketId);
  if (!tradeable) {
    return { valid: false, reason: 'Market not tradeable' };
  }

  // Check edge within bounds
  if (bet.edge < config.minEdge) {
    return { valid: false, reason: `Edge ${bet.edge} below minimum ${config.minEdge}` };
  }
  if (bet.edge > config.maxEdge) {
    return { valid: false, reason: `Edge ${bet.edge} above maximum ${config.maxEdge}` };
  }

  // Check confidence
  if (config.onlyHighConfidence && bet.confidence !== 'HIGH') {
    return { valid: false, reason: 'Confidence not HIGH' };
  }

  return { valid: true };
}
