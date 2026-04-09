"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const telegraf_1 = require("telegraf");
const dotenv_1 = __importDefault(require("dotenv"));
const truth_api_1 = require("./truth-api");
const polymarket_api_1 = require("./polymarket-api");
dotenv_1.default.config();
// Environment variables
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const NETLIFY_SITE_URL = process.env.NETLIFY_SITE_URL || '';
const ADMIN_SECRET = process.env.ADMIN_SECRET || '';
const NOTIFICATION_THRESHOLD = parseFloat(process.env.NOTIFICATION_THRESHOLD || '10');
const POLL_INTERVAL_MINUTES = parseInt(process.env.POLL_INTERVAL_MINUTES || '5');
if (!TELEGRAM_BOT_TOKEN) {
    console.error('ERROR: TELEGRAM_BOT_TOKEN is required');
    process.exit(1);
}
// Initialize bot and APIs
const bot = new telegraf_1.Telegraf(TELEGRAM_BOT_TOKEN);
const polymarketAPI = new polymarket_api_1.PolymarketAPI(NETLIFY_SITE_URL, ADMIN_SECRET);
// Store authorized users and their notification preferences
const authorizedUsers = new Set();
let lastNotifiedBets = new Set();
let isPolling = false;
// ==================== COMMANDS ====================
/**
 * /start - Welcome message
 */
bot.command('start', async (ctx) => {
    const userId = ctx.from?.id;
    if (userId) {
        authorizedUsers.add(userId);
    }
    const welcomeMessage = `
🤖 *Welcome to Edge Trader Bot!*

I'm your automated trading assistant for Polymarket. I monitor Truth Machine for high-edge opportunities and keep you updated on your positions.

*Available Commands:*
📊 /edges - Show top betting opportunities
📈 /status - Check bot status and performance
📋 /positions - View open positions
💰 /sell - Force sell a position
⚙️ /config - View or update bot settings
🔔 /notify - Toggle notifications
❓ /help - Show this help message

You will receive automatic notifications when high-edge (>10%) opportunities are found.
  `;
    await ctx.reply(welcomeMessage, { parse_mode: 'Markdown' });
});
/**
 * /help - Show help
 */
bot.command('help', async (ctx) => {
    const helpMessage = `
🤖 *Edge Trader Bot Help*

*Commands:*
/start - Welcome and start the bot
/edges - Fetch top opportunities from Truth Machine (limit: 5, min edge: 5%)
/status - Get bot status from Netlify API
/positions - Show all open positions with PnL
/sell \[position_id\] - Force sell a position (admin only)
/config - Show current configuration (admin only)
/config \[key=value\] - Update configuration (admin only)
/notify - Toggle automatic notifications
/help - Show this message

*Notification Format:*
🔥 HIGH EDGE: Question | Edge: +XX% | Bet SIDE

*Examples:*
/edges
/status
/positions
/sell abc-123
/config autoTrade=false
  `;
    await ctx.reply(helpMessage, { parse_mode: 'Markdown' });
});
/**
 * /edges - Fetch best bets from Truth Machine
 */
bot.command('edges', async (ctx) => {
    await ctx.reply('🔍 Fetching best opportunities from Truth Machine...');
    try {
        const response = await truth_api_1.truthAPI.getBestBets(5, 5);
        if (response.bets.length === 0) {
            await ctx.reply('📭 No opportunities found with edge >= 5%');
            return;
        }
        let message = `📊 *Top ${response.bets.length} Opportunities*\n\n`;
        response.bets.forEach((bet, index) => {
            const edgeEmoji = bet.edge >= 15 ? '🔥' : bet.edge >= 10 ? '⚡' : '📊';
            message += `${index + 1}. ${edgeEmoji} *${escapeMarkdown(bet.question.substring(0, 60))}*${bet.question.length > 60 ? '...' : ''}\n`;
            message += `   Edge: +${bet.edge.toFixed(2)}% | Side: ${bet.side}\n`;
            message += `   Confidence: ${(bet.confidence * 100).toFixed(1)}%\n`;
            message += `   [View Market](${bet.url})\n\n`;
        });
        message += `_Last updated: ${new Date().toLocaleString()}_`;
        await ctx.reply(message, {
            parse_mode: 'Markdown',
            link_preview_options: { is_disabled: true }
        });
    }
    catch (error) {
        console.error('Error fetching edges:', error);
        await ctx.reply('❌ Error fetching opportunities. Please try again later.');
    }
});
/**
 * /status - Get bot status
 */
bot.command('status', async (ctx) => {
    await ctx.reply('📡 Checking bot status...');
    try {
        const status = await polymarketAPI.getStatus();
        const message = polymarketAPI.formatStatus(status);
        await ctx.reply(message, { parse_mode: 'Markdown' });
    }
    catch (error) {
        console.error('Error fetching status:', error);
        await ctx.reply('❌ Error fetching bot status. Is the Netlify site configured correctly?');
    }
});
/**
 * /positions - Get open positions
 */
bot.command('positions', async (ctx) => {
    await ctx.reply('📋 Fetching open positions...');
    try {
        const positions = await polymarketAPI.getPositions();
        const message = polymarketAPI.formatPositions(positions);
        await ctx.reply(message, { parse_mode: 'Markdown' });
    }
    catch (error) {
        console.error('Error fetching positions:', error);
        await ctx.reply('❌ Error fetching positions. Please try again later.');
    }
});
/**
 * /sell - Force sell a position
 */
bot.command('sell', async (ctx) => {
    const messageText = ctx.message?.text || '';
    const args = messageText.split(' ').slice(1);
    if (args.length < 1) {
        await ctx.reply('❌ Usage: /sell [position_id]\n\nUse /positions to see position IDs.');
        return;
    }
    const positionId = args[0];
    await ctx.reply(`💰 Attempting to sell position \`${positionId}\`...`, { parse_mode: 'Markdown' });
    try {
        const result = await polymarketAPI.sellPosition(positionId);
        if (result.success) {
            await ctx.reply(`✅ ${result.message}`);
        }
        else {
            await ctx.reply(`❌ ${result.message}`);
        }
    }
    catch (error) {
        console.error('Error selling position:', error);
        await ctx.reply('❌ Error selling position. Please check the ID and try again.');
    }
});
/**
 * /config - View or update configuration
 */
bot.command('config', async (ctx) => {
    const messageText = ctx.message?.text || '';
    const args = messageText.split(' ').slice(1);
    // If no args, show current config
    if (args.length === 0) {
        try {
            const config = await polymarketAPI.getConfig();
            if (config) {
                const message = polymarketAPI.formatConfig(config);
                await ctx.reply(message, { parse_mode: 'Markdown' });
            }
            else {
                await ctx.reply('⚙️ Bot Configuration:\n\nUnable to fetch config from API.\n\n_Default Settings:_\n📊 Min Edge: 5%\n💵 Max Position: $100\n📅 Max Daily Trades: 10\n🎯 Risk Level: moderate\n❌ Auto Trading: Disabled');
            }
        }
        catch (error) {
            console.error('Error fetching config:', error);
            await ctx.reply('❌ Error fetching configuration.');
        }
        return;
    }
    // Update config
    const updateArg = args[0];
    if (!updateArg.includes('=')) {
        await ctx.reply('❌ Usage: /config [key=value]\n\nExample: /config autoTrade=true\n\nAvailable keys:\n- minEdge\n- maxPositionSize\n- maxDailyTrades\n- riskLevel\n- autoTrade');
        return;
    }
    const [key, value] = updateArg.split('=');
    const validKeys = ['minEdge', 'maxPositionSize', 'maxDailyTrades', 'riskLevel', 'autoTrade'];
    if (!validKeys.includes(key)) {
        await ctx.reply(`❌ Invalid key: ${key}\n\nValid keys: ${validKeys.join(', ')}`);
        return;
    }
    await ctx.reply(`⚙️ Updating ${key}...`);
    try {
        let parsedValue = value;
        if (key === 'autoTrade') {
            parsedValue = value === 'true';
        }
        else if (key === 'minEdge' || key === 'maxPositionSize') {
            parsedValue = parseFloat(value);
        }
        else if (key === 'maxDailyTrades') {
            parsedValue = parseInt(value);
        }
        const result = await polymarketAPI.updateConfig({ [key]: parsedValue });
        if (result.success) {
            await ctx.reply(`✅ ${result.message}\n\n${key} = ${parsedValue}`);
        }
        else {
            await ctx.reply(`❌ ${result.message}`);
        }
    }
    catch (error) {
        console.error('Error updating config:', error);
        await ctx.reply('❌ Error updating configuration.');
    }
});
/**
 * /notify - Toggle notifications
 */
bot.command('notify', async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId) {
        await ctx.reply('❌ Unable to identify user.');
        return;
    }
    const messageText = ctx.message?.text || '';
    const args = messageText.split(' ').slice(1);
    if (args.length === 0) {
        const isSubscribed = authorizedUsers.has(userId);
        await ctx.reply(`🔔 Notifications are currently ${isSubscribed ? 'ENABLED' : 'DISABLED'}\n\nUse /notify on or /notify off to toggle.`);
        return;
    }
    const action = args[0].toLowerCase();
    if (action === 'on') {
        authorizedUsers.add(userId);
        await ctx.reply('🔔 Notifications ENABLED!\n\nYou will receive alerts when high-edge (>10%) opportunities are found.');
    }
    else if (action === 'off') {
        authorizedUsers.delete(userId);
        await ctx.reply('🔕 Notifications DISABLED.\n\nUse /notify on to re-enable.');
    }
    else {
        await ctx.reply('❌ Usage: /notify on or /notify off');
    }
});
// ==================== NOTIFICATION SYSTEM ====================
/**
 * Poll Truth Machine for high-edge opportunities
 */
async function pollHighEdgeOpportunities() {
    if (authorizedUsers.size === 0) {
        return; // No users to notify
    }
    try {
        const highEdgeBets = await truth_api_1.truthAPI.getHighEdgeOpportunities(NOTIFICATION_THRESHOLD);
        for (const bet of highEdgeBets) {
            const betId = `${bet.id}-${bet.timestamp}`;
            // Skip if already notified
            if (lastNotifiedBets.has(betId)) {
                continue;
            }
            // Add to notified set
            lastNotifiedBets.add(betId);
            // Limit set size to prevent memory issues
            if (lastNotifiedBets.size > 100) {
                const iterator = lastNotifiedBets.values();
                const first = iterator.next().value;
                if (first) {
                    lastNotifiedBets.delete(first);
                }
            }
            // Notify all authorized users
            const notification = truth_api_1.truthAPI.formatBetNotification(bet);
            for (const userId of authorizedUsers) {
                try {
                    await bot.telegram.sendMessage(userId, notification, {
                        parse_mode: 'Markdown'
                    });
                }
                catch (error) {
                    console.error(`Failed to notify user ${userId}:`, error);
                }
            }
        }
    }
    catch (error) {
        console.error('Error polling for opportunities:', error);
    }
}
/**
 * Start polling loop
 */
function startPolling() {
    if (isPolling)
        return;
    isPolling = true;
    console.log(`📡 Starting polling every ${POLL_INTERVAL_MINUTES} minutes...`);
    // Poll immediately on start
    pollHighEdgeOpportunities();
    // Set up interval
    setInterval(() => {
        pollHighEdgeOpportunities();
    }, POLL_INTERVAL_MINUTES * 60 * 1000);
}
/**
 * Escape markdown characters
 */
function escapeMarkdown(text) {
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
// ==================== START BOT ====================
// Launch bot
bot.launch()
    .then(() => {
    console.log('🤖 Edge Trader Bot started!');
    console.log(`📡 Telegram Bot Token: ${TELEGRAM_BOT_TOKEN.substring(0, 10)}...`);
    console.log(`🌐 Netlify URL: ${NETLIFY_SITE_URL || 'Not configured'}`);
    console.log(`📊 Notification Threshold: ${NOTIFICATION_THRESHOLD}%`);
    console.log(`⏱️ Poll Interval: ${POLL_INTERVAL_MINUTES} minutes`);
    // Start polling for high-edge opportunities
    startPolling();
})
    .catch((error) => {
    console.error('Failed to start bot:', error);
    process.exit(1);
});
// Graceful stop
process.once('SIGINT', () => {
    console.log('\n👋 Shutting down bot...');
    bot.stop('SIGINT');
});
process.once('SIGTERM', () => {
    console.log('\n👋 Shutting down bot...');
    bot.stop('SIGTERM');
});
//# sourceMappingURL=bot.js.map