"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.truthAPI = exports.TruthMachineAPI = void 0;
const axios_1 = __importDefault(require("axios"));
class TruthMachineAPI {
    constructor() {
        this.baseURL = 'https://truthmachine.live';
        this.client = axios_1.default.create({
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
    async getBestBets(limit = 5, minEdge = 5) {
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
        }
        catch (error) {
            console.error('Error fetching best bets from Truth Machine:', error);
            throw new Error('Failed to fetch best bets from Truth Machine API');
        }
    }
    /**
     * Check for high-edge opportunities (>10%)
     */
    async getHighEdgeOpportunities(threshold = 10) {
        try {
            const response = await this.getBestBets(20, threshold);
            return response.bets.filter(bet => bet.edge >= threshold);
        }
        catch (error) {
            console.error('Error fetching high-edge opportunities:', error);
            return [];
        }
    }
    /**
     * Format a bet for Telegram notification
     */
    formatBetNotification(bet) {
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
    escapeMarkdown(text) {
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
exports.TruthMachineAPI = TruthMachineAPI;
exports.truthAPI = new TruthMachineAPI();
//# sourceMappingURL=truth-api.js.map