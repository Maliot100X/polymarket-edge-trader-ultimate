export interface EdgeOpportunity {
  id: string;
  marketId: string;
  marketName: string;
  model: string;
  modelProbability: number;
  polymarketProbability: number;
  edge: number;
  expectedReturn: number;
  side: 'YES' | 'NO';
  confidence: number;
  timestamp: string;
  status: 'ACTIVE' | 'EXECUTED' | 'EXPIRED' | 'REJECTED';
  action?: 'OPEN' | 'CLOSE';
}

export interface Position {
  id: string;
  marketId: string;
  marketName: string;
  side: 'YES' | 'NO';
  entryPrice: number;
  currentPrice: number;
  quantity: number;
  pnl: number;
  pnlPercent: number;
  entryTime: string;
  model: string;
  stopLoss: number;
  takeProfit: number;
  status: 'OPEN' | 'CLOSING' | 'CLOSED';
}

export interface Portfolio {
  totalValue: number;
  availableBalance: number;
  investedAmount: number;
  totalPnl: number;
  totalPnlPercent: number;
  dailyPnl: number;
  dailyPnlPercent: number;
  openPositions: number;
  totalTrades: number;
  winRate: number;
  avgHoldingTime: number;
}

export interface CycleHistory {
  id: string;
  timestamp: string;
  duration: number;
  opportunitiesFound: number;
  positionsOpened: number;
  positionsClosed: number;
  pnl: number;
  errors: string[];
  models: string[];
}

export interface Trade {
  id: string;
  marketId: string;
  marketName: string;
  side: 'YES' | 'NO';
  action: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  value: number;
  timestamp: string;
  pnl?: number;
  model: string;
}

export interface StrategyConfig {
  minEdge: number;
  maxPositionSize: number;
  maxPositions: number;
  stopLoss: number;
  takeProfit: number;
  enableAutoTrade: boolean;
  selectedModels: string[];
  maxConcurrentPerMarket: number;
  cooldownMinutes: number;
}

export interface PnLDataPoint {
  timestamp: string;
  value: number;
  cumulative: number;
}

export interface EdgeDistribution {
  range: string;
  count: number;
  executed: number;
}

export interface ModelPerformance {
  model: string;
  trades: number;
  wins: number;
  losses: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
}

export interface DashboardStats {
  portfolio: Portfolio;
  recentEdges: EdgeOpportunity[];
  openPositions: Position[];
  recentTrades: Trade[];
  cycleHistory: CycleHistory[];
  pnlHistory: PnLDataPoint[];
  edgeDistribution: EdgeDistribution[];
  modelPerformance: ModelPerformance[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  context?: Record<string, unknown>;
}
