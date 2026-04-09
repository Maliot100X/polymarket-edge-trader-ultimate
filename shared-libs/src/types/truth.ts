export interface TruthMarket {
  slug: string;
  question: string;
  side: 'YES' | 'NO';
  ai_probability: number;
  market_price: number;
  edge: number;
  confidence: 'high' | 'medium' | 'low';
  volume: number;
  category: string;
  analyzed_at: string;
  url: string;
}

export interface TruthApiResponse {
  markets: TruthMarket[];
  count: number;
  generated_at: string;
}

export interface EdgeCalculation {
  slug: string;
  side: 'YES' | 'NO';
  aiProbability: number;
  marketPrice: number;
  edge: number;
  recommendation: 'BUY' | 'SELL' | 'HOLD';
}

export interface EdgeFilter {
  minEdge?: number;
  maxEdge?: number;
  minPrice?: number;
  maxPrice?: number;
  categories?: string[];
  confidence?: ('high' | 'medium' | 'low')[];
}
