// ==========================================
// Edge Trader Bot - Background Worker
// Netlify Function: Scheduled (15-min polling)
// ==========================================

import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { executeTradingCycle } from '../../src/lib/bot/cycle';
import { getConfig, getBotState, saveBotState, addLog } from '../../src/lib/bot/store';

// Handler for scheduled background execution
export const handler: Handler = async (
  event: HandlerEvent,
  context: HandlerContext
) => {
  context.callbackWaitsForEmptyEventLoop = false;

  // Check if this is a scheduled invocation
  const isScheduled = event.headers['x-netlify-event'] === 'schedule' ||
                      event.httpMethod === 'GET' && !event.queryStringParameters?.manual;

  try {
    const config = await getConfig();

    // Check if bot is enabled
    if (!config.enabled) {
      await addLog('INFO', 'Background cycle skipped - bot disabled');
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          skipped: true,
          reason: 'Bot disabled',
        }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // Check if another cycle is running
    const state = await getBotState();
    if (state.isRunning) {
      await addLog('WARN', 'Background cycle skipped - another cycle running');
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          skipped: true,
          reason: 'Cycle already running',
        }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    // Check last poll time (avoid duplicate cycles)
    if (isScheduled && state.lastPollAt) {
      const lastPoll = new Date(state.lastPollAt);
      const now = new Date();
      const minutesSinceLastPoll = (now.getTime() - lastPoll.getTime()) / (1000 * 60);

      if (minutesSinceLastPoll < config.pollInterval - 1) {
        await addLog('INFO', 'Background cycle skipped - too soon', {
          minutesSinceLastPoll: Math.round(minutesSinceLastPoll),
          pollInterval: config.pollInterval,
        });
        return {
          statusCode: 200,
          body: JSON.stringify({
            success: true,
            skipped: true,
            reason: 'Too soon since last poll',
            minutesSinceLastPoll: Math.round(minutesSinceLastPoll),
          }),
          headers: { 'Content-Type': 'application/json' },
        };
      }
    }

    // Execute trading cycle
    await addLog('INFO', 'Background cycle starting', {
      scheduled: isScheduled,
      time: new Date().toISOString(),
    });

    const result = await executeTradingCycle();

    // Return result
    return {
      statusCode: result.success ? 200 : 500,
      body: JSON.stringify({
        success: result.success,
        scheduled: isScheduled,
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
    await addLog('ERROR', 'Background cycle error', { error: errorMsg });

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: errorMsg,
        scheduled: isScheduled,
        timestamp: new Date().toISOString(),
      }),
      headers: { 'Content-Type': 'application/json' },
    };
  }
};
