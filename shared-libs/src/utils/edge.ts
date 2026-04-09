import { TruthMarket } from '../types/truth.js';

export interface EdgeCalculation {
  slug: string;
  side: 'YES' | 'NO';
  aiProbability: number;
  marketPrice: number;
  edge: number;
  recommendation: 'BUY' | 'SELL' | 'HOLD';
}

export function calculateEdge(market: TruthMarket): EdgeCalculation {
  const aiProb = market.ai_probability;
  const marketPrice = market.market_price;
  
  // Edge = AI probability - market price for recommended side
  let edge: number;
  
  if (market.side === 'YES') {
    edge = aiProb - marketPrice;
  } else {
    edge = (1 - aiProb) - marketPrice;
  }

  let recommendation: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
  if (edge > 0.05) recommendation = 'BUY';
  else if (edge < -0.05) recommendation = 'SELL';

  return {
    slug: market.slug,
    side: market.side,
    aiProbability: aiProb,
    marketPrice: marketPrice,
    edge: edge,
    recommendation,
  };
}

export function calculateTargetPrice(
  fillPrice: number,
  edgeAtEntry: number,
  captureRatio: number = 0.6,
  minProfit: number = 0.01,
  maxTarget: number = 0.95
): number {
  let target = fillPrice + edgeAtEntry * captureRatio;
  
  // Ensure minimum profit
  if (target < fillPrice + minProfit) {
    target = fillPrice + minProfit;
  }
  
  // Cap at max target
  if (target > maxTarget) {
    target = maxTarget;
  }
  
  return target;
}

export function updateTargetRatchet(
  currentTarget: number,
  originalTarget: number,
  entryPrice: number,
  newEdge: number,
  captureRatio: number = 0.6
): number {
  // Calculate new target based on updated edge
  const newTarget = entryPrice + newEdge * captureRatio;
  
  // Never go below midpoint of entry and original target
  const floor = (entryPrice + originalTarget) / 2;
  
  if (newEdge > 0 && newTarget > currentTarget) {
    // Edge increased, raise target
    return Math.min(newTarget, 0.95);
  } else if (newEdge < 0 && newTarget < currentTarget) {
    // Edge decreased, lower target but not below floor
    return Math.max(newTarget, floor, entryPrice + 0.01);
  }
  
  return currentTarget;
}

export function checkStopLoss(
  entryPrice: number,
  currentPrice: number,
  stopLossPct: number = 0.30
): boolean {
  const loss = (entryPrice - currentPrice) / entryPrice;
  return loss >= stopLossPct;
}

export function formatEdgePercent(edge: number): string {
  const sign = edge > 0 ? '+' : '';
  return `${sign}${(edge * 100).toFixed(1)}%`;
}

export function isEdgeValid(edge: number, minEdge: number = 0.06): boolean {
  return edge >= minEdge;
}
