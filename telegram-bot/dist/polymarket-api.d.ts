export interface Position {
    id: string;
    marketId: string;
    question: string;
    side: 'YES' | 'NO';
    size: number;
    entryPrice: number;
    currentPrice: number;
    pnl: number;
    pnlPercent: number;
    status: 'OPEN' | 'CLOSED';
    openedAt: string;
}
export interface BotStatus {
    status: 'running' | 'paused' | 'error';
    uptime: number;
    lastTrade: string | null;
    totalPositions: number;
    openPositions: number;
    totalPnl: number;
    version: string;
}
export interface BotConfig {
    minEdge: number;
    maxPositionSize: number;
    maxDailyTrades: number;
    riskLevel: 'conservative' | 'moderate' | 'aggressive';
    autoTrade: boolean;
}
export declare class PolymarketAPI {
    private client;
    private netlifyUrl;
    private adminSecret;
    constructor(netlifyUrl: string, adminSecret: string);
    /**
     * Get bot status from Netlify API
     */
    getStatus(): Promise<BotStatus>;
    /**
     * Get open positions
     */
    getPositions(): Promise<Position[]>;
    /**
     * Force sell a position
     */
    sellPosition(positionId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Get bot configuration
     */
    getConfig(): Promise<BotConfig | null>;
    /**
     * Update bot configuration
     */
    updateConfig(config: Partial<BotConfig>): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * Format positions for display
     */
    formatPositions(positions: Position[]): string;
    /**
     * Format status for display
     */
    formatStatus(status: BotStatus): string;
    /**
     * Format config for display
     */
    formatConfig(config: BotConfig): string;
    /**
     * Escape markdown characters
     */
    private escapeMarkdown;
}
//# sourceMappingURL=polymarket-api.d.ts.map