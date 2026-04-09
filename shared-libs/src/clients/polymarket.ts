import axios, { AxiosInstance } from 'axios';
import { PolymarketEvent, PolymarketMarket, TradingInfo } from '../types/polymarket.js';

export class PolymarketGammaClient {
  private client: AxiosInstance;
  private baseUrl: string;
  private cache: Map<string, { data: any; timestamp: number }>;
  private cacheTtl: number;

  constructor(options?: { baseUrl?: string; cacheTtl?: number }) {
    this.baseUrl = options?.baseUrl || 'https://gamma-api.polymarket.com';
    this.cacheTtl = options?.cacheTtl || 5 * 60 * 1000; // 5 minutes
    this.cache = new Map();

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Accept': 'application/json',
      },
    });
  }

  async getEventBySlug(slug: string): Promise<PolymarketEvent | null> {
    const cacheKey = `event-${slug}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheTtl) {
      return cached.data;
    }

    try {
      const response = await this.client.get<PolymarketEvent[]>('/events', {
        params: { slug },
      });
      
      const event = response.data[0] || null;
      
      if (event) {
        this.cache.set(cacheKey, { data: event, timestamp: Date.now() });
      }
      
      return event;
    } catch (error) {
      console.error(`Failed to fetch event ${slug}:`, error);
      return cached?.data || null;
    }
  }

  async resolveSlugToTradingInfo(compoundSlug: string): Promise<TradingInfo | null> {
    // Split compound slug: "event-slug--market-slug"
    const parts = compoundSlug.split('--');
    if (parts.length !== 2) {
      console.error(`Invalid compound slug format: ${compoundSlug}`);
      return null;
    }

    const [eventSlug, marketSlug] = parts;
    
    try {
      const event = await this.getEventBySlug(eventSlug);
      if (!event) return null;

      const market = event.markets.find(m => m.slug === marketSlug);
      if (!market) {
        console.error(`Market ${marketSlug} not found in event ${eventSlug}`);
        return null;
      }

      return {
        tokenId: market.yesTokenId,
        slug: compoundSlug,
        negRisk: market.negRisk || false,
        active: market.active && !market.closed,
        yesTokenId: market.yesTokenId,
        noTokenId: market.noTokenId,
      };
    } catch (error) {
      console.error(`Failed to resolve ${compoundSlug}:`, error);
      return null;
    }
  }

  async getMarketOrderBook(tokenId: string): Promise<any> {
    // Note: Order book requires CLOB API, not Gamma API
    // This is just a placeholder for the structure
    throw new Error('Order book requires CLOB client authentication');
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export const gammaClient = new PolymarketGammaClient();
