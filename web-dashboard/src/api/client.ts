import axios, { AxiosInstance, AxiosError } from 'axios';
import type { 
  EdgeOpportunity, 
  Position, 
  Portfolio, 
  CycleHistory, 
  Trade,
  StrategyConfig,
  DashboardStats,
  ApiResponse,
  LogEntry,
  ModelPerformance
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/.netlify/functions';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        console.error('API Error:', error.message);
        return Promise.reject(error);
      }
    );
  }

  // Dashboard Stats
  async getDashboardStats(): Promise<ApiResponse<DashboardStats>> {
    try {
      const response = await this.client.get<DashboardStats>('/dashboard-stats');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Edge Opportunities
  async getEdgeOpportunities(): Promise<ApiResponse<EdgeOpportunity[]>> {
    try {
      const response = await this.client.get<EdgeOpportunity[]>('/edge-opportunities');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Positions
  async getPositions(): Promise<ApiResponse<Position[]>> {
    try {
      const response = await this.client.get<Position[]>('/positions');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  async closePosition(positionId: string): Promise<ApiResponse<{ success: boolean }>> {
    try {
      const response = await this.client.post<{ success: boolean }>(`/positions/${positionId}/close`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Portfolio
  async getPortfolio(): Promise<ApiResponse<Portfolio>> {
    try {
      const response = await this.client.get<Portfolio>('/portfolio');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Trades
  async getTrades(limit: number = 50): Promise<ApiResponse<Trade[]>> {
    try {
      const response = await this.client.get<Trade[]>(`/trades?limit=${limit}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Cycle History
  async getCycleHistory(): Promise<ApiResponse<CycleHistory[]>> {
    try {
      const response = await this.client.get<CycleHistory[]>('/cycle-history');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Strategy Config
  async getStrategyConfig(): Promise<ApiResponse<StrategyConfig>> {
    try {
      const response = await this.client.get<StrategyConfig>('/config');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  async updateStrategyConfig(config: Partial<StrategyConfig>): Promise<ApiResponse<StrategyConfig>> {
    try {
      const response = await this.client.post<StrategyConfig>('/config', config);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Logs
  async getLogs(limit: number = 100): Promise<ApiResponse<LogEntry[]>> {
    try {
      const response = await this.client.get<LogEntry[]>(`/logs?limit=${limit}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Model Performance
  async getModelPerformance(): Promise<ApiResponse<ModelPerformance[]>> {
    try {
      const response = await this.client.get<ModelPerformance[]>('/model-performance');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  // Health Check
  async healthCheck(): Promise<ApiResponse<{ status: string; timestamp: string }>> {
    try {
      const response = await this.client.get<{ status: string; timestamp: string }>('/health');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: this.getErrorMessage(error) };
    }
  }

  private getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
      return error.response?.data?.error || error.message || 'Unknown API error';
    }
    return error instanceof Error ? error.message : 'Unknown error';
  }
}

export const apiClient = new ApiClient();

// Mock data generator for development
export const mockData = {
  portfolio: (): Portfolio => ({
    totalValue: 25000 + Math.random() * 5000,
    availableBalance: 15000 + Math.random() * 3000,
    investedAmount: 8000 + Math.random() * 2000,
    totalPnl: 2500 + Math.random() * 1000,
    totalPnlPercent: 12.5 + Math.random() * 5,
    dailyPnl: 150 + Math.random() * 100,
    dailyPnlPercent: 0.6 + Math.random() * 0.4,
    openPositions: 3 + Math.floor(Math.random() * 3),
    totalTrades: 150 + Math.floor(Math.random() * 50),
    winRate: 55 + Math.floor(Math.random() * 15),
    avgHoldingTime: 12 + Math.floor(Math.random() * 8),
  }),

  edges: (): EdgeOpportunity[] => {
    const models = ['Claude', 'GPT-4', 'DeepSeek', 'Perplexity'];
    const edges: EdgeOpportunity[] = [];
    for (let i = 0; i < 8; i++) {
      const modelProb = 0.3 + Math.random() * 0.5;
      const polyProb = modelProb + (Math.random() - 0.5) * 0.2;
      const edge = modelProb - polyProb;
      edges.push({
        id: `edge-${i}`,
        marketId: `market-${i}`,
        marketName: ['BTC >$100k', 'Trump Wins 2024', 'Rate Cut Q1', 'ETH ETF', 'Sports Team A', 'Election Turnout', 'GDP Growth', 'Inflation Target'][i],
        model: models[Math.floor(Math.random() * models.length)],
        modelProbability: modelProb,
        polymarketProbability: polyProb,
        edge: edge,
        expectedReturn: Math.abs(edge) * 100,
        side: edge > 0 ? 'YES' : 'NO',
        confidence: 0.6 + Math.random() * 0.35,
        timestamp: new Date(Date.now() - i * 300000).toISOString(),
        status: Math.random() > 0.7 ? 'EXECUTED' : 'ACTIVE',
      });
    }
    return edges.sort((a, b) => Math.abs(b.edge) - Math.abs(a.edge));
  },

  positions: (): Position[] => [
    {
      id: 'pos-1',
      marketId: 'market-1',
      marketName: 'BTC >$100k by EOY',
      side: 'YES',
      entryPrice: 0.65,
      currentPrice: 0.72,
      quantity: 100,
      pnl: 700,
      pnlPercent: 10.77,
      entryTime: new Date(Date.now() - 86400000).toISOString(),
      model: 'Claude',
      stopLoss: 0.55,
      takeProfit: 0.85,
      status: 'OPEN',
    },
    {
      id: 'pos-2',
      marketId: 'market-2',
      marketName: 'Trump Wins 2024',
      side: 'NO',
      entryPrice: 0.48,
      currentPrice: 0.42,
      quantity: 200,
      pnl: 1200,
      pnlPercent: 12.5,
      entryTime: new Date(Date.now() - 172800000).toISOString(),
      model: 'GPT-4',
      stopLoss: 0.58,
      takeProfit: 0.32,
      status: 'OPEN',
    },
    {
      id: 'pos-3',
      marketId: 'market-3',
      marketName: 'Fed Rate Cut Q1',
      side: 'YES',
      entryPrice: 0.38,
      currentPrice: 0.35,
      quantity: 150,
      pnl: -450,
      pnlPercent: -7.89,
      entryTime: new Date(Date.now() - 43200000).toISOString(),
      model: 'DeepSeek',
      stopLoss: 0.30,
      takeProfit: 0.55,
      status: 'OPEN',
    },
  ],

  cycleHistory: (): CycleHistory[] => {
    const cycles: CycleHistory[] = [];
    for (let i = 0; i < 10; i++) {
      cycles.push({
        id: `cycle-${i}`,
        timestamp: new Date(Date.now() - i * 3600000).toISOString(),
        duration: 30 + Math.floor(Math.random() * 120),
        opportunitiesFound: 3 + Math.floor(Math.random() * 10),
        positionsOpened: 0 + Math.floor(Math.random() * 3),
        positionsClosed: 0 + Math.floor(Math.random() * 2),
        pnl: (Math.random() - 0.3) * 500,
        errors: Math.random() > 0.8 ? ['Timeout on API call'] : [],
        models: ['Claude', 'GPT-4', 'DeepSeek'].slice(0, 2 + Math.floor(Math.random() * 2)),
      });
    }
    return cycles;
  },

  pnlHistory: (): { timestamp: string; value: number; cumulative: number }[] => {
    const data: { timestamp: string; value: number; cumulative: number }[] = [];
    let cumulative = 20000;
    for (let i = 30; i >= 0; i--) {
      const value = (Math.random() - 0.4) * 500;
      cumulative += value;
      data.push({
        timestamp: new Date(Date.now() - i * 86400000).toISOString(),
        value,
        cumulative,
      });
    }
    return data;
  },
};
