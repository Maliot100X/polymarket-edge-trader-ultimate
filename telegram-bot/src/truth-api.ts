import axios, { AxiosInstance } from 'axios';

export interface TruthBet {
  id: string;
  question: string;
  edge: number;
  side: 'YES' | 'NO';
  confidence: number;
  market_slug: string;
  url: string;
  timestamp: string;
}

export interface BestBetsResponse {
  bets: TruthBet[];
  timestamp: string;
  count: number;
}

export class TruthMachineAPI {
  private client: AxiosInstance;
  private baseURL: string = 'https://truthmachine.live';

  constructor() {
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'EdgeTraderBot/1.0'
      }
    });
  }

  /**
   * Fetch best bets from Truth Machine API
   */
  async getBestBets(limit: number = 5, minEdge: number = 5): Promise<BestBetsResponse> {
    try {
      const response = await this.client.get('/api/best-bets', {
        params: {
          limit,
          min_edge: minEdge
        }
      });

      return {
        bets: response.data.bets || response.data || [],
        timestamp: new Date().toISOString(),
        count: response.data.count || (response.data.bets?.length || 0)
      };
    } catch (error) {
      console.error('Error fetching best bets from Truth Machine:', error);
      throw new Error('Failed to fetch best bets from Truth Machine API');
    }
  }

  /**
   * Check for high-edge opportunities (>10%)
   */
  async getHighEdgeOpportunities(threshold: number = 10): Promise<TruthBet[]> {
    try {
      const response = await this.getBestBets(20, threshold);
      return response.bets.filter(bet => bet.edge >= threshold);
    } catch (error) {
      console.error('Error fetching high-edge opportunities:', error);
      return [];
    }
  }

  /**
   * Format a bet for Telegram notification
   */
  formatBetNotification(bet: TruthBet): string {
    const edgeEmoji = bet.edge >= 15 ? '🔥' : bet.edge >= 10 ? '⚡' : '📊';
    return `${edgeEmoji} *HIGH EDGE OPPORTUNITY*\n\n` +
      `*Question:* ${this.escapeMarkdown(bet.question)}\n` +
      `*Edge:* +${bet.edge.toFixed(2)}%\n` +
      `*Side:* ${bet.side}\n` +
      `*Confidence:* ${(bet.confidence * 100).toFixed(1)}%\n\n` +
      `[View on Polymarket](${bet.url})`;
  }

  /**
   * Escape markdown characters for Telegram
   */
  private escapeMarkdown(text: string): string {
    return text
      .replace(/\\/g, '\\\\')
      .replace(/\*/g, '\\*')
      .replace(/_/g, '\\_')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/~/g, '\\~')
      .replace(/`/g, '\\`')
      .replace(/>/g, '\\>')
      .replace(/#/g, '\\#')
      .replace(/\+/g, '\\+')
      .replace(/-/g, '\\-')
      .replace(/=/g, '\\=')
      .replace(/\|/g, '\\|')
      .replace(/{/g, '\\{')
      .replace(/}/g, '\\}')
      .replace(/\./g, '\\.')
      .replace(/!/g, '\\!');
  }
}

export const truthAPI = new TruthMachineAPI();
