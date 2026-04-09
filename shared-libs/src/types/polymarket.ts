export interface PolymarketEvent {
  id: string;
  slug: string;
  title: string;
  description?: string;
  markets: PolymarketMarket[];
}

export interface PolymarketMarket {
  id: string;
  slug: string;
  question: string;
  conditionId: string;
  clobTokenIds: string[];
  yesTokenId: string;
  noTokenId: string;
  active: boolean;
  closed: boolean;
  negRisk?: boolean;
  outcomes: string[];
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface OrderBookEntry {
  price: number;
  size: number;
}

export interface ClobOrder {
  tokenId: string;
  side: 'BUY' | 'SELL';
  type: 'FOK' | 'GTC';
  size: number;
  price?: number;
}

export interface Position {
  tokenId: string;
  marketSlug: string;
  side: 'YES' | 'NO';
  shares: number;
  avgPrice: number;
  unrealizedPnl: number;
}

export interface TradingInfo {
  tokenId: string;
  slug: string;
  negRisk: boolean;
  active: boolean;
  yesTokenId: string;
  noTokenId: string;
}
