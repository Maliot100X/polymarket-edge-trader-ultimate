# Edge Trader Telegram Bot

A Telegram bot for the Polymarket Edge Trader system that provides real-time notifications for high-edge betting opportunities.

## Features

- 📊 **/edges** - Fetch top 5 betting opportunities from Truth Machine (min edge: 5%)
- 📈 **/status** - Check bot status, uptime, positions, and PnL
- 📋 **/positions** - View all open positions with real-time PnL
- 💰 **/sell** - Force sell a position by ID
- ⚙️ **/config** - View and update bot configuration
- 🔔 **/notify** - Toggle automatic notifications
- **Auto-polling** - Checks Truth Machine every 5 minutes for high-edge (>10%) opportunities

## Installation

```bash
# Install dependencies
npm install

# Copy and configure environment variables
cp .env.example .env
# Edit .env with your values
```

## Environment Variables

```
TELEGRAM_BOT_TOKEN=your_bot_token_here
NETLIFY_SITE_URL=https://your-site.netlify.app
ADMIN_SECRET=your_admin_secret_here
NOTIFICATION_THRESHOLD=10
POLL_INTERVAL_MINUTES=5
```

## Building and Running

```bash
# Build TypeScript
npm run build

# Start the bot
npm start

# Or run in development mode
npm run dev
```

## Notification Format

When high-edge opportunities are found, the bot sends:

```
🔥 HIGH EDGE OPPORTUNITY

Question: [Market Question]
Edge: +XX%
Side: YES/NO
Confidence: XX%

[View on Polymarket]
```

## Project Structure

```
telegram-bot/
├── package.json
├── tsconfig.json
├── .env.example
├── README.md
└── src/
    ├── bot.ts           # Main bot file with commands
    ├── truth-api.ts     # Truth Machine API wrapper
    └── polymarket-api.ts # Polymarket/Netlify API client
```

## API Integration

- **Truth Machine API**: `https://truthmachine.live/api/best-bets`
- **Netlify Edge Trader**: `/api/status`, `/api/positions`, `/api/sell`, `/api/config`

## License

MIT
