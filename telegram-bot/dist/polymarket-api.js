"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PolymarketAPI = void 0;
const axios_1 = __importDefault(require("axios"));
class PolymarketAPI {
    constructor(netlifyUrl, adminSecret) {
        this.netlifyUrl = netlifyUrl.replace(/\/$/, '');
        this.adminSecret = adminSecret;
        this.client = axios_1.default.create({
            timeout: 15000,
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'X-Admin-Secret': this.adminSecret,
                'User-Agent': 'EdgeTraderBot/1.0'
            }
        });
    }
    /**
     * Get bot status from Netlify API
     */
    async getStatus() {
        try {
            const response = await this.client.get(`${this.netlifyUrl}/api/status`);
            return response.data;
        }
        catch (error) {
            console.error('Error fetching bot status:', error);
            return {
                status: 'error',
                uptime: 0,
                lastTrade: null,
                totalPositions: 0,
                openPositions: 0,
                totalPnl: 0,
                version: 'unknown'
            };
        }
    }
    /**
     * Get open positions
     */
    async getPositions() {
        try {
            const response = await this.client.get(`${this.netlifyUrl}/api/positions`);
            return response.data.positions || [];
        }
        catch (error) {
            console.error('Error fetching positions:', error);
            return [];
        }
    }
    /**
     * Force sell a position
     */
    async sellPosition(positionId) {
        try {
            const response = await this.client.post(`${this.netlifyUrl}/api/sell`, {
                positionId,
                secret: this.adminSecret
            });
            return {
                success: true,
                message: response.data.message || 'Position sold successfully'
            };
        }
        catch (error) {
            console.error('Error selling position:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to sell position'
            };
        }
    }
    /**
     * Get bot configuration
     */
    async getConfig() {
        try {
            const response = await this.client.get(`${this.netlifyUrl}/api/config`, {
                headers: { 'X-Admin-Secret': this.adminSecret }
            });
            return response.data;
        }
        catch (error) {
            console.error('Error fetching config:', error);
            return null;
        }
    }
    /**
     * Update bot configuration
     */
    async updateConfig(config) {
        try {
            const response = await this.client.post(`${this.netlifyUrl}/api/config`, {
                ...config,
                secret: this.adminSecret
            });
            return {
                success: true,
                message: response.data.message || 'Configuration updated'
            };
        }
        catch (error) {
            console.error('Error updating config:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Failed to update configuration'
            };
        }
    }
    /**
     * Format positions for display
     */
    formatPositions(positions) {
        if (positions.length === 0) {
            return '📭 *No open positions*\n\nAll positions have been closed.';
        }
        let message = `📊 *Open Positions (${positions.length})*\n\n`;
        positions.forEach((pos, index) => {
            const pnlEmoji = pos.pnl >= 0 ? '🟢' : '🔴';
            message += `${index + 1}. *${this.escapeMarkdown(pos.question.substring(0, 50))}*${pos.question.length > 50 ? '...' : ''}\n`;
            message += `   Side: ${pos.side} | Size: $${pos.size.toFixed(2)}\n`;
            message += `   Entry: ${(pos.entryPrice * 100).toFixed(1)}¢ | Current: ${(pos.currentPrice * 100).toFixed(1)}¢\n`;
            message += `   ${pnlEmoji} PnL: $${pos.pnl.toFixed(2)} (${pos.pnlPercent >= 0 ? '+' : ''}${pos.pnlPercent.toFixed(2)}%)\n`;
            message += `   ID: \`${pos.id}\`\n\n`;
        });
        const totalPnl = positions.reduce((sum, p) => sum + p.pnl, 0);
        const totalEmoji = totalPnl >= 0 ? '🟢' : '🔴';
        message += `${totalEmoji} *Total Unrealized PnL: $${totalPnl.toFixed(2)}*`;
        return message;
    }
    /**
     * Format status for display
     */
    formatStatus(status) {
        const statusEmoji = status.status === 'running' ? '🟢' : status.status === 'paused' ? '⏸️' : '🔴';
        const uptimeHours = Math.floor(status.uptime / 3600);
        const uptimeMinutes = Math.floor((status.uptime % 3600) / 60);
        let message = `${statusEmoji} *Bot Status: ${status.status.toUpperCase()}*\n\n`;
        message += `⏱️ Uptime: ${uptimeHours}h ${uptimeMinutes}m\n`;
        message += `📈 Total Positions: ${status.totalPositions}\n`;
        message += `📊 Open Positions: ${status.openPositions}\n`;
        message += `💰 Total PnL: $${status.totalPnl.toFixed(2)}\n`;
        message += `🔧 Version: ${status.version}\n`;
        if (status.lastTrade) {
            const lastTrade = new Date(status.lastTrade);
            message += `🕐 Last Trade: ${lastTrade.toLocaleString()}\n`;
        }
        else {
            message += `🕐 Last Trade: None\n`;
        }
        return message;
    }
    /**
     * Format config for display
     */
    formatConfig(config) {
        const autoTradeEmoji = config.autoTrade ? '✅' : '❌';
        let message = `⚙️ *Bot Configuration*\n\n`;
        message += `📊 Min Edge: ${config.minEdge}%\n`;
        message += `💵 Max Position: $${config.maxPositionSize}\n`;
        message += `📅 Max Daily Trades: ${config.maxDailyTrades}\n`;
        message += `🎯 Risk Level: ${config.riskLevel}\n`;
        message += `${autoTradeEmoji} Auto Trading: ${config.autoTrade ? 'Enabled' : 'Disabled'}\n`;
        return message;
    }
    /**
     * Escape markdown characters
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
exports.PolymarketAPI = PolymarketAPI;
//# sourceMappingURL=polymarket-api.js.map