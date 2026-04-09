// ==========================================
// Edge Trader Bot - Status & Config API
// Netlify Function: /api/bot-status
// ==========================================

import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { getBotState, getConfig, getPositions, getLogs, saveConfig, clearAllData } from '../../src/lib/bot/store';
import { getClientStatus } from '../../src/lib/bot/client';
import { getCycleStatus } from '../../src/lib/bot/cycle';

export const handler: Handler = async (
  event: HandlerEvent,
  context: HandlerContext
) => {
  context.callbackWaitsForEmptyEventLoop = false;

  const path = event.path.replace('/api/bot-status', '').replace(/^\//, '');

  try {
    // GET /api/bot-status - Get full status
    if (event.httpMethod === 'GET' && !path) {
      const [state, config, positions, logs, clientStatus, cycleStatus] = await Promise.all([
        getBotState(),
        getConfig(),
        getPositions(),
        getLogs(50),
        getClientStatus(),
        getCycleStatus(),
      ]);

      // Sanitize config (hide secrets)
      const safeConfig = {
        ...config,
        privateKey: config.privateKey ? '***' : undefined,
        apiKey: config.apiKey ? '***' : undefined,
        apiSecret: config.apiSecret ? '***' : undefined,
        passphrase: config.passphrase ? '***' : undefined,
      };

      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          status: cycleStatus,
          config: safeConfig,
          client: clientStatus,
          positions: positions.slice(-20).reverse(), // Last 20
          logs,
          stats: {
            totalTrades: state.totalTrades,
            winningTrades: state.winningTrades,
            losingTrades: state.losingTrades,
            totalPnl: state.totalPnl,
            winRate: state.totalTrades > 0
              ? Math.round((state.winningTrades / state.totalTrades) * 1000) / 10
              : 0,
          },
        }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // GET /api/bot-status/config - Get config only
    if (event.httpMethod === 'GET' && path === 'config') {
      const config = await getConfig();

      // Sanitize
      const safeConfig = {
        ...config,
        privateKey: config.privateKey ? '***' : undefined,
        apiKey: config.apiKey ? '***' : undefined,
        apiSecret: config.apiSecret ? '***' : undefined,
        passphrase: config.passphrase ? '***' : undefined,
      };

      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, config: safeConfig }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // GET /api/bot-status/positions - Get positions only
    if (event.httpMethod === 'GET' && path === 'positions') {
      const positions = await getPositions();
      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, positions }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // GET /api/bot-status/logs - Get logs
    if (event.httpMethod === 'GET' && path === 'logs') {
      const limit = parseInt(event.queryStringParameters?.limit || '100', 10);
      const logs = await getLogs(limit);
      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, logs }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // POST /api/bot-status/config - Update config
    if (event.httpMethod === 'POST' && path === 'config') {
      if (!event.body) {
        return {
          statusCode: 400,
          body: JSON.stringify({ success: false, error: 'Missing body' }),
          headers: { 'Content-Type': 'application/json' },
        };
      }

      const updates = JSON.parse(event.body);

      // Validate config updates
      if (updates.minEdge !== undefined && updates.minEdge < 0) {
        return {
          statusCode: 400,
          body: JSON.stringify({ success: false, error: 'minEdge must be >= 0' }),
          headers: { 'Content-Type': 'application/json' },
        };
      }

      await saveConfig(updates);

      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, message: 'Config updated' }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // POST /api/bot-status/reset - Reset all data
    if (event.httpMethod === 'POST' && path === 'reset') {
      await clearAllData();
      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, message: 'All data cleared' }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // Unknown path
    return {
      statusCode: 404,
      body: JSON.stringify({ success: false, error: 'Not found' }),
      headers: { 'Content-Type': 'application/json' },
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);

    return {
      statusCode: 500,
      body: JSON.stringify({ success: false, error: errorMsg }),
      headers: { 'Content-Type': 'application/json' },
    };
  }
};
