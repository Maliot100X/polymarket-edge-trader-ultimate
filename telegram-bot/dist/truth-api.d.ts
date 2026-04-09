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
export declare class TruthMachineAPI {
    private client;
    private baseURL;
    constructor();
    /**
     * Fetch best bets from Truth Machine API
     */
    getBestBets(limit?: number, minEdge?: number): Promise<BestBetsResponse>;
    /**
     * Check for high-edge opportunities (>10%)
     */
    getHighEdgeOpportunities(threshold?: number): Promise<TruthBet[]>;
    /**
     * Format a bet for Telegram notification
     */
    formatBetNotification(bet: TruthBet): string;
    /**
     * Escape markdown characters for Telegram
     */
    private escapeMarkdown;
}
export declare const truthAPI: TruthMachineAPI;
//# sourceMappingURL=truth-api.d.ts.map