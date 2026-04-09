import axios, { AxiosInstance } from 'axios';
import { TruthApiResponse, TruthMarket, EdgeFilter } from '../types/truth.js';

export class TruthMachineClient {
  private client: AxiosInstance;
  private baseUrl: string;
  private cache: Map<string, { data: TruthMarket[]; timestamp: number }>;
  private cacheTtl: number;

  constructor(options?: { baseUrl?: string; cacheTtl?: number }) {
    this.baseUrl = options?.baseUrl || 'https://truthmachine.live';
    this.cacheTtl = options?.cacheTtl || 15 * 60 * 1000; // 15 minutes
    this.cache = new Map();

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Accept': 'application/json',
      },
    });
  }

  async getBestBets(limit: number = 50, minEdge: number = 0): Promise<TruthMarket[]> {
    const cacheKey = `best-bets-${limit}-${minEdge}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheTtl) {
      return cached.data;
    }

    try {
      const response = await this.client.get<TruthApiResponse>(
        `/api/best-bets?limit=${limit}&min_edge=${minEdge}`
      );
      
      this.cache.set(cacheKey, {
        data: response.data.markets,
        timestamp: Date.now(),
      });
      
      return response.data.markets;
    } catch (error) {
      console.error('Failed to fetch best bets:', error);
      return cached?.data || [];
    }
  }

  async getMarketAnalysis(slug: string): Promise<TruthMarket | null> {
    try {
      const response = await this.client.get<TruthMarket>(
        `/.netlify/functions/get-analysis?slug=${encodeURIComponent(slug)}`
      );
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch analysis for ${slug}:`, error);
      return null;
    }
  }

  filterMarkets(markets: TruthMarket[], filter: EdgeFilter): TruthMarket[] {
    return markets.filter((market) => {
      if (filter.minEdge !== undefined && market.edge < filter.minEdge) return false;
      if (filter.maxEdge !== undefined && market.edge > filter.maxEdge) return false;
      if (filter.minPrice !== undefined && market.market_price < filter.minPrice) return false;
      if (filter.maxPrice !== undefined && market.market_price > filter.maxPrice) return false;
      if (filter.categories !== undefined && !filter.categories.includes(market.category)) return false;
      if (filter.confidence !== undefined && !filter.confidence.includes(market.confidence)) return false;
      return true;
    });
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export const truthClient = new TruthMachineClient();
