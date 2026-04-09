// ==========================================
// Edge Trader Bot - Core Types
// ==========================================

export interface BestBet {
  marketId: string;
  outcome: string;
  side: 'YES' | 'NO';
  edge: number;
  fillPrice: number;
  targetPrice: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  source: string;
  timestamp: string;
  aiRationale?: string;
}

export interface BotPosition {
  id: string;
  marketId: string;
  marketSlug?: string;
  outcome: string;
  side: 'YES' | 'NO';
  entryPrice: number;
  targetPrice: number;
  stopLossPrice: number;
  size: number;
  status: 'OPEN' | 'FILLED' | 'SELLING' | 'SOLD' | 'EXPIRED' | 'STOPPED';
  entryOrderId?: string;
  exitOrderId?: string;
  exitReason?: 'TARGET' | 'STOP_LOSS' | 'REVERSAL' | 'TIME_DECAY' | 'MANUAL';
  createdAt: string;
  updatedAt: string;
  filledAt?: string;
  soldAt?: string;
  sellPrice?: number;
  pnl?: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  originalEdge: number;
  captureRatio: number;
}

export interface BotConfig {
  enabled: boolean;
  apiKey?: string;
  apiSecret?: string;
  passphrase?: string;
  privateKey?: string;
  funderAddress?: string;
  minEdge: number;
  maxEdge: number;
  captureRatio: number;
  stopLossPercent: number;
  positionSize: number;
  maxPositions: number;
  pollInterval: number; // minutes
  onlyHighConfidence: boolean;
  autoSell: boolean;
  timeDecayMinutes: number;
  gammaApiUrl: string;
  polymarketApiUrl: string;
  truthMachineApiUrl: string;
}

export interface BotState {
  positions: BotPosition[];
  config: BotConfig;
  isRunning: boolean;
  lastPollAt?: string;
  lastError?: string;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  totalPnl: number;
  cycleCount: number;
}

export interface MarketInfo {
  id: string;
  slug: string;
  question: string;
  description?: string;
  active: boolean;
  closed: boolean;
  outcomes: string[];
  outcomePrices?: number[];
}

export interface OrderRequest {
  marketId: string;
  side: 'YES' | 'NO';
  size: number;
  price: number;
  type: 'FOK' | 'GTC' | 'GTD';
}

export interface OrderResult {
  success: boolean;
  orderId?: string;
  filled: boolean;
  filledSize?: number;
  filledPrice?: number;
  error?: string;
}

export interface SellTrigger {
  type: 'TARGET' | 'STOP_LOSS' | 'REVERSAL' | 'TIME_DECAY' | 'MANUAL';
  reason: string;
  currentPrice: number;
  timestamp: string;
}

export interface CycleResult {
  success: boolean;
  timestamp: string;
  duration: number;
  newPositions: number;
  closedPositions: number;
  errors: string[];
  betsChecked: number;
}

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface BotLog {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: Record<string, unknown>;
}
