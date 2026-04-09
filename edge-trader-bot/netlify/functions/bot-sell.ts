// ==========================================
// Edge Trader Bot - Force Sell API
// Netlify Function: /api/bot-sell
// ==========================================

import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import { getPositionById, updatePosition, getOpenPositions, updateStats, addLog } from '../../src/lib/bot/store';
import { sellPosition, getMarketPrice } from '../../src/lib/bot/client';

export const handler: Handler = async (
  event: HandlerEvent,
  context: HandlerContext
) => {
  context.callbackWaitsForEmptyEventLoop = false;

  try {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
      return {
        statusCode: 405,
        body: JSON.stringify({ error: 'Method not allowed - use POST' }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Missing request body' }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    const body = JSON.parse(event.body);
    const { positionId, marketId, all = false } = body;

    const results: Array<{
      positionId: string;
      success: boolean;
      error?: string;
      pnl?: number;
    }> = [];

    // Sell all open positions
    if (all) {
      const positions = await getOpenPositions();

      if (positions.length === 0) {
        return {
          statusCode: 200,
          body: JSON.stringify({
            success: true,
            message: 'No open positions to sell',
            results: [],
          }),
          headers: { 'Content-Type': 'application/json' },
        };
      }

      for (const position of positions) {
        const result = await executeSell(position.id, 'MANUAL');
        results.push(result);
      }
    }
    // Sell specific position by ID
    else if (positionId) {
      const result = await executeSell(positionId, 'MANUAL');
      results.push(result);
    }
    // Sell by market ID
    else if (marketId) {
      const positions = await getOpenPositions();
      const position = positions.find((p) => p.marketId === marketId);

      if (!position) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `No open position found for market ${marketId}`,
          }),
          headers: { 'Content-Type': 'application/json' },
        };
      }

      const result = await executeSell(position.id, 'MANUAL');
      results.push(result);
    }
    else {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: 'Missing positionId, marketId, or all=true',
        }),
        headers: { 'Content-Type': 'application/json' },
      };
    }

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.length - successCount;
    const totalPnl = results.reduce((sum, r) => sum + (r.pnl || 0), 0);

    return {
      statusCode: failCount === 0 ? 200 : 207, // Multi-status if partial failures
      body: JSON.stringify({
        success: failCount === 0,
        partial: failCount > 0 && successCount > 0,
        summary: {
          total: results.length,
          sold: successCount,
          failed: failCount,
          totalPnl: Math.round(totalPnl * 10000) / 10000,
        },
        results,
        timestamp: new Date().toISOString(),
      }),
      headers: { 'Content-Type': 'application/json' },
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);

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

// Helper to execute sell for a position
async function executeSell(
  positionId: string,
  reason: 'MANUAL' | 'TARGET' | 'STOP_LOSS' | 'REVERSAL' | 'TIME_DECAY'
): Promise<{
  positionId: string;
  success: boolean;
  error?: string;
  pnl?: number;
  sellPrice?: number;
}> {
  try {
    const position = await getPositionById(positionId);

    if (!position) {
      return { positionId, success: false, error: 'Position not found' };
    }

    if (position.status !== 'OPEN' && position.status !== 'FILLED') {
      return { positionId, success: false, error: `Position status is ${position.status}` };
    }

    // Update to SELLING
    await updatePosition(positionId, { status: 'SELLING' });

    // Get current price
    const sellSide = position.side === 'YES' ? 'NO' : 'YES';
    const currentPrice = await getMarketPrice(position.marketId, sellSide);

    if (!currentPrice) {
      await updatePosition(positionId, { status: 'FILLED' });
      return { positionId, success: false, error: 'Could not get current price' };
    }

    // Execute sell
    const result = await sellPosition(position.marketId, sellSide, position.size, currentPrice);

    if (result.success && result.filled) {
      // Calculate PnL
      const sellPrice = result.filledPrice || currentPrice;
      const pnl = (sellPrice - position.entryPrice) * position.size;
      const isWin = pnl > 0;

      // Update position
      await updatePosition(positionId, {
        status: 'SOLD',
        exitReason: reason,
        soldAt: new Date().toISOString(),
        sellPrice,
        pnl,
      });

      // Update stats
      await updateStats(pnl, isWin);

      await addLog('INFO', `Manual sell executed: ${position.marketId}`, {
        positionId,
        sellPrice,
        pnl: Math.round(pnl * 10000) / 10000,
        reason,
      });

      return {
        positionId,
        success: true,
        pnl: Math.round(pnl * 10000) / 10000,
        sellPrice,
      };
    } else {
      // Revert status
      await updatePosition(positionId, { status: 'FILLED' });

      const errorMsg = result.error || 'Sell not filled';
      await addLog('ERROR', `Manual sell failed: ${position.marketId}`, {
        positionId,
        error: errorMsg,
      });

      return { positionId, success: false, error: errorMsg };
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);

    // Revert status on error
    try {
      await updatePosition(positionId, { status: 'FILLED' });
    } catch {
      // Ignore
    }

    await addLog('ERROR', `Manual sell exception: ${positionId}`, { error: errorMsg });

    return { positionId, success: false, error: errorMsg };
  }
}
