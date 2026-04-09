// ==========================================
// Edge Trader Bot - Cycle Dispatcher
// Netlify Function: /api/bot-cycle
// ==========================================

import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { executeTradingCycle } from '../../src/lib/bot/cycle';
import { addLog } from '../../src/lib/bot/store';

// Netlify Function handler
export const handler: Handler = async (
  event: HandlerEvent,
  context: HandlerContext
) => {
  context.callbackWaitsForEmptyEventLoop = false;

  try {
    // Log invocation
    await addLog('INFO', 'Bot cycle dispatcher invoked', {
      method: event.httpMethod,
      trigger: event.headers['user-agent'] || 'manual',
    });

    // Only allow POST or GET
    if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') {
      return {
        statusCode: 405,
        body: JSON.stringify({ error: 'Method not allowed' }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // Execute trading cycle
    const result = await executeTradingCycle();

    // Return result
    return {
      statusCode: result.success ? 200 : 500,
      body: JSON.stringify({
        success: result.success,
        timestamp: result.timestamp,
        duration: result.duration,
        newPositions: result.newPositions,
        closedPositions: result.closedPositions,
        betsChecked: result.betsChecked,
        errors: result.errors,
      }),
      headers: { 'Content-Type': 'application/json' },
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Bot cycle dispatcher error', { error: errorMsg });

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: errorMsg,
        timestamp: new Date().toISOString(),
      }),
      headers: { 'Content-Type': 'application/json' },
    };
  }
};
