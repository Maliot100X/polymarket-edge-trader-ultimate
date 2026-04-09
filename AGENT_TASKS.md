# 🤖 AGENT DELEGATION PLAN - Edge Trader Ultimate

## Agent Assignments:

### 1. PI AGENT → Core Trading Bot (`/edge-trader-bot/`)
**Task:** Build complete autonomous trading bot following build plan exactly
**Files to create:**
- Next.js project with TypeScript
- src/lib/bot/types.ts
- src/lib/bot/store.ts (Netlify Blobs)
- src/lib/bot/client.ts (Polymarket CLOB)
- src/lib/bot/market.ts (Gamma API)
- src/lib/bot/cycle.ts (core trading logic)
- netlify/functions/bot-*.ts
- package.json, netlify.toml

### 2. OFFICIAL CLAUDE → Telegram Bot (`/telegram-bot/`)
**Task:** Build Telegram bot for notifications and control
**Features:**
- /edges command - show top edge opportunities
- /status command - bot status
- /positions command - show open positions
- /sell command - force sell
- /config command - update settings
- Real-time notifications for trades

### 3. GEMINI AGENT → Web Dashboard (`/web-dashboard/`)
**Task:** Build beautiful dashboard using modern UI
**Features:**
- Live edge opportunities display
- Portfolio P&L tracking
- Position management UI
- Strategy configuration
- Cycle history logs
- Charts and analytics

### 4. OPENCLAUDE → Netlify SDK Extensions (`/netlify-extensions/`)
**Task:** Build Netlify SDK extensions for deployment
**Features:**
- Custom build plugins
- Environment variable management
- Deployment hooks
- Extension UI components

### 5. OPENCODE → Shared Libraries (`/shared-libs/`)
**Task:** Build shared utilities
**Files:**
- Polymarket API clients
- Truth Machine API wrapper
- Common types
- Utility functions
- Config validators

### 6. KING HERMES → Orchestration
**Task:**
- Monitor all agents
- Install missing dependencies
- Verify all files created
- Integrate all components
- Create CI/CD workflows
- Push to GitHub
- Prepare Netlify deployment
