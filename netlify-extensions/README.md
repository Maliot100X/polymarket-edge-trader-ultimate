# Polymarket Edge Trader - Netlify Extension

Netlify SDK Extension for the Polymarket Edge Trader system.

## Features

- **Build Validation**: Validates required environment variables before deployment
- **Deployment Notifications**: Sends Telegram notifications on successful deploys
- **Dashboard UI**: Provides a dashboard panel with bot status, positions, and quick actions

## Installation

```bash
npm install
npm run build
```

## Files

- `src/index.ts` - Extension entry point
- `src/build-event-handler.ts` - Pre-build validation
- `src/deployment-hook.ts` - Post-deployment notifications
- `src/ui/surface.tsx` - Dashboard UI components
- `manifest.yml` - Extension manifest
- `netlify.toml` - Extension configuration

## Required Environment Variables

- `NETLIFY_BLOBS_TOKEN` - Netlify Blobs access token
- `TELEGRAM_BOT_TOKEN` - Telegram bot token for notifications
- `TELEGRAM_CHAT_ID` - Telegram chat ID for notifications

## License

MIT
