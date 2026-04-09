# 🤖 Polymarket Edge Trader Ultimate

> **Autonomous AI-powered trading bot for Polymarket prediction markets**

[![Netlify Status](https://api.netlify.com/api/v1/badges/YOUR_SITE_ID/deploy-status)](https://app.netlify.com/sites/YOUR_SITE_NAME/overview)

## 🎯 What This Does

An autonomous trading system that:
1. **Scans** Truth Machine API for mispriced markets (AI edge detection)
2. **Trades** automatically on Polymarket using FOK orders
3. **Manages** positions with dynamic targets
4. **Exits** via: target-hit, stop-loss, AI reversal, time decay
5. **Notifies** via Telegram with real-time alerts
6. **Displays** via Web Dashboard with live P&L

## 📁 Project Structure

```
.
├── edge-trader-bot/          # Core trading bot (Next.js + Netlify)
│   ├── src/lib/bot/         # Trading logic
│   └── netlify/functions/   # Serverless functions
├── telegram-bot/            # Telegram notifications bot
├── web-dashboard/           # React trading dashboard
├── netlify-extensions/      # Netlify SDK extensions
├── shared-libs/             # Shared TypeScript libraries
└── .github/workflows/       # CI/CD automation
```

## 🚀 Quick Start

### Prerequisites
- [Netlify account](https://netlify.com) (free)
- [Polymarket account](https://polymarket.com)
- Polygon wallet with USDC
- Telegram Bot Token (optional)

### 1. Clone & Setup
```bash
git clone https://github.com/YOUR_USERNAME/polymarket-edge-trader-ultimate.git
cd polymarket-edge-trader-ultimate/edge-trader-bot
npm install
```

### 2. Environment Variables
Create `.env.local`:
```env
# Required
POLYMARKET_PRIVATE_KEY=0x...
POLYMARKET_FUNDER=0x...
NETLIFY_API_TOKEN=...
ADMIN_SECRET=...

# Optional (Telegram)
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=...
```

### 3. Deploy
```bash
npm run build
netlify deploy --prod
```

## 📊 Features

### 🤖 Autonomous Trading
- Polls Truth Machine every 15 minutes
- Detects edges >6% (configurable)
- Places FOK orders (no stuck positions)
- Dynamic target pricing
- Auto-exit on: target, stop-loss, reversal, decay

### 📱 Telegram Bot
- `/edges` - Show top opportunities
- `/status` - Bot health status
- `/positions` - Open positions
- `/sell [id]` - Force sell position
- Real-time high-edge alerts (>10%)

### 🖥️ Web Dashboard
- Live edge opportunities table
- Portfolio P&L tracking
- Position management UI
- Strategy configuration
- Cycle history logs
- Real-time charts

### 🔧 Netlify Extensions
- Build validation
- Deployment notifications
- Dashboard UI panel

## 💰 Trading Strategy

```
Edge = AI_Probability - Market_Price

Example:
- Market: "Will US invade Cuba?"
- AI says: 96% NO (4% YES)
- Market price: 26¢ YES (74¢ NO)
- Edge: (1-0.04) - 0.74 = 22%
→ BUY NO

Target = fillPrice + edge * captureRatio
Stop-Loss = 30% (configurable)
Max Hold = 30 days
```

## 📊 Architecture

```
Truth Machine API (Free)
        ↓
Edge Detection (every 15min)
        ↓
Filter & Rank by Edge Size
        ↓
Resolve Market → Token ID
        ↓
Place FOK Order (CLOB)
        ↓
Position Management
        ↓
Exit on: Target/Stop/Reversal/Decay
```

## 🛡️ Safety Features

- ✅ FOK orders only (never stuck)
- ✅ Circuit breakers (drawdown limits)
- ✅ Price range filters (5¢-90¢)
- ✅ Max position limits
- ✅ Stop-loss protection
- ✅ Time decay auto-sell
- ✅ AI reversal detection

## ⚠️ Risk Warning

**NOT FINANCIAL ADVICE**
- AI can be wrong (probabilistic)
- Never trade more than you can afford to lose
- Monitor daily - don't "set and forget"
- Test with small amounts first
- Markets can be illiquid

## 📚 Documentation

- [Build Plan](https://alphastack.fun/downloads/POLYMARKET-EDGE-TRADER-BUILD-PLAN.md)
- [Truth Machine API](https://truthmachine.live/api-docs)
- [Polymarket CLOB](https://docs.polymarket.com/)

## 🤝 Contributing

Pull requests welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md)

## 📄 License

MIT License - See [LICENSE](./LICENSE)

---

**Built with ❤️ by King Hermes & Agent Fleet**
*Polymarket Edge Trader Ultimate - Trade smarter, not harder*
