// ==========================================
// Edge Trader Bot - Trading Cycle (6 Phases)
// ==========================================

import {
  BestBet,
  BotPosition,
  CycleResult,
  SellTrigger,
  OrderResult,
} from './types';
import {
  getBotState,
  saveBotState,
  getPositions,
  addPosition,
  updatePosition,
  getOpenPositions,
  getPositionByMarketId,
  getConfig,
  addLog,
  updateStats,
} from './store';
import {
  fetchBestBets,
  filterBets,
  validateBet,
  isMarketTradeable,
  getCurrentOdds,
  calculatePositionSize,
} from './market';
import {
  placeFOKOrder,
  sellPosition,
  getMarketPrice,
  isClientConfigured,
} from './client';

// ==========================================
// PHASE 1: Initialize
// ==========================================
async function phaseInitialize(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await addLog('INFO', '=== CYCLE START ===');

    const state = await getBotState();
    const config = await getConfig();

    // Check if bot is enabled
    if (!config.enabled) {
      return { success: false, error: 'Bot is disabled' };
    }

    // Check if client is configured
    const configured = await isClientConfigured();
    if (!configured) {
      return { success: false, error: 'Client not configured - missing credentials' };
    }

    // Update state to running
    await saveBotState({
      isRunning: true,
      lastPollAt: new Date().toISOString(),
    });

    await addLog('INFO', 'Cycle initialized', {
      positions: state.positions.length,
      openPositions: (await getOpenPositions()).length,
    });

    return { success: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Phase 1 - Initialize failed', { error: msg });
    return { success: false, error: msg };
  }
}

// ==========================================
// PHASE 2: Fetch & Filter Bets
// ==========================================
async function phaseFetchBets(): Promise<{
  success: boolean;
  bets: BestBet[];
  error?: string;
}> {
  try {
    await addLog('INFO', 'Phase 2 - Fetching best bets');

    // Fetch from Truth Machine API
    const allBets = await fetchBestBets();

    if (allBets.length === 0) {
      await addLog('WARN', 'No bets returned from API');
      return { success: true, bets: [] };
    }

    await addLog('INFO', `Fetched ${allBets.length} raw bets`);

    // Filter by criteria
    const filteredBets = await filterBets(allBets);

    await addLog('INFO', `Filtered to ${filteredBets.length} valid bets`, {
      highConfidence: filteredBets.filter((b) => b.confidence === 'HIGH').length,
    });

    return { success: true, bets: filteredBets };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Phase 2 - Fetch bets failed', { error: msg });
    return { success: false, bets: [], error: msg };
  }
}

// ==========================================
// PHASE 3: Evaluate Open Positions
// ==========================================
async function phaseEvaluatePositions(): Promise<{
  success: boolean;
  positionsToSell: { position: BotPosition; trigger: SellTrigger }[];
  error?: string;
}> {
  try {
    await addLog('INFO', 'Phase 3 - Evaluating open positions');

    const positions = await getOpenPositions();
    const positionsToSell: { position: BotPosition; trigger: SellTrigger }[] = [];

    if (positions.length === 0) {
      await addLog('INFO', 'No open positions to evaluate');
      return { success: true, positionsToSell: [] };
    }

    const config = await getConfig();
    const now = new Date().toISOString();

    for (const position of positions) {
      const trigger = await evaluatePosition(position, config.timeDecayMinutes);

      if (trigger) {
        positionsToSell.push({ position, trigger });
        await addLog('INFO', `Sell trigger detected for ${position.marketId}`, {
          trigger: trigger.type,
          reason: trigger.reason,
          currentPrice: trigger.currentPrice,
        });
      }
    }

    await addLog('INFO', `Evaluated ${positions.length} positions`, {
      toSell: positionsToSell.length,
    });

    return { success: true, positionsToSell };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Phase 3 - Evaluate positions failed', { error: msg });
    return { success: false, positionsToSell: [], error: msg };
  }
}

// Evaluate single position for sell triggers
async function evaluatePosition(
  position: BotPosition,
  timeDecayMinutes: number
): Promise<SellTrigger | null> {
  const now = new Date();
  const filledAt = position.filledAt ? new Date(position.filledAt) : null;

  // Get current market price
  const currentOdds = await getCurrentOdds(position.marketId);
  if (!currentOdds) {
    return null;
  }

  const currentPrice = position.side === 'YES' ? currentOdds.yes : currentOdds.no;

  // TRIGGER 1: Target price hit
  if (currentPrice >= position.targetPrice) {
    return {
      type: 'TARGET',
      reason: `Target hit: ${currentPrice.toFixed(4)} >= ${position.targetPrice.toFixed(4)}`,
      currentPrice,
      timestamp: now.toISOString(),
    };
  }

  // TRIGGER 2: Stop loss hit
  if (currentPrice <= position.stopLossPrice) {
    return {
      type: 'STOP_LOSS',
      reason: `Stop loss hit: ${currentPrice.toFixed(4)} <= ${position.stopLossPrice.toFixed(4)}`,
      currentPrice,
      timestamp: now.toISOString(),
    };
  }

  // TRIGGER 3: Time decay (position held too long)
  if (filledAt) {
    const holdTimeMinutes = (now.getTime() - filledAt.getTime()) / (1000 * 60);
    if (holdTimeMinutes >= timeDecayMinutes) {
      return {
        type: 'TIME_DECAY',
        reason: `Time decay: held for ${Math.round(holdTimeMinutes)} minutes`,
        currentPrice,
        timestamp: now.toISOString(),
      };
    }
  }

  // TRIGGER 4: AI Reversal detection (edge flipped negative)
  // Check if current market conditions suggest position is wrong
  const marketTradeable = await isMarketTradeable(position.marketId);
  if (!marketTradeable) {
    return {
      type: 'REVERSAL',
      reason: 'Market no longer tradeable (reversed/resolved)',
      currentPrice,
      timestamp: now.toISOString(),
    };
  }

  return null;
}

// ==========================================
// PHASE 4: Execute Sells
// ==========================================
async function phaseExecuteSells(
  positionsToSell: { position: BotPosition; trigger: SellTrigger }[]
): Promise<{
  success: boolean;
  sold: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let sold = 0;

  if (positionsToSell.length === 0) {
    return { success: true, sold: 0, errors: [] };
  }

  await addLog('INFO', `Phase 4 - Executing ${positionsToSell.length} sells`);

  for (const { position, trigger } of positionsToSell) {
    try {
      // Update status to SELLING
      await updatePosition(position.id, { status: 'SELLING' });

      // Determine sell side (opposite of position)
      const sellSide = position.side === 'YES' ? 'NO' : 'YES';

      // Execute sell
      const result = await sellPosition(
        position.marketId,
        sellSide,
        position.size,
        trigger.currentPrice
      );

      if (result.success && result.filled) {
        // Calculate PnL
        const pnl = (trigger.currentPrice - position.entryPrice) * position.size;
        const isWin = pnl > 0;

        // Update position as SOLD
        await updatePosition(position.id, {
          status: 'SOLD',
          exitReason: trigger.type,
          soldAt: new Date().toISOString(),
          sellPrice: trigger.currentPrice,
          pnl,
        });

        // Update stats
        await updateStats(pnl, isWin);

        await addLog('INFO', `Position sold: ${position.marketId}`, {
          trigger: trigger.type,
          pnl: pnl.toFixed(4),
          sellPrice: trigger.currentPrice,
        });

        sold++;
      } else if (result.success && !result.filled) {
        // Not filled, revert to FILLED status
        await updatePosition(position.id, { status: 'FILLED' });
        await addLog('WARN', `Sell not filled for ${position.marketId}`, {
          reason: result.error,
        });
      } else {
        // Error selling
        await updatePosition(position.id, { status: 'FILLED' });
        const errorMsg = result.error || 'Unknown error';
        errors.push(`Sell failed for ${position.marketId}: ${errorMsg}`);
        await addLog('ERROR', `Sell failed for ${position.marketId}`, { error: errorMsg });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      errors.push(`Sell error for ${position.marketId}: ${msg}`);
      await addLog('ERROR', `Sell exception for ${position.marketId}`, { error: msg });
      // Revert status
      await updatePosition(position.id, { status: 'FILLED' });
    }
  }

  return { success: errors.length === 0, sold, errors };
}

// ==========================================
// PHASE 5: Execute Buys
// ==========================================
async function phaseExecuteBuys(bets: BestBet[]): Promise<{
  success: boolean;
  placed: number;
  filled: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let placed = 0;
  let filled = 0;

  if (bets.length === 0) {
    return { success: true, placed: 0, filled: 0, errors: [] };
  }

  const config = await getConfig();
  const openPositions = await getOpenPositions();

  // Check max positions
  const availableSlots = config.maxPositions - openPositions.length;
  if (availableSlots <= 0) {
    await addLog('INFO', 'Max positions reached, skipping buys');
    return { success: true, placed: 0, filled: 0, errors: [] };
  }

  await addLog('INFO', `Phase 5 - Executing buys (slots: ${availableSlots})`);

  // Sort by edge descending, then confidence
  const sortedBets = [...bets]
    .filter((b) => b.confidence === 'HIGH' || !config.onlyHighConfidence)
    .sort((a, b) => b.edge - a.edge);

  // Take only available slots
  const betsToExecute = sortedBets.slice(0, availableSlots);

  for (const bet of betsToExecute) {
    try {
      // Validate bet
      const validation = await validateBet(bet);
      if (!validation.valid) {
        await addLog('WARN', `Skipping invalid bet: ${bet.marketId}`, {
          reason: validation.reason,
        });
        continue;
      }

      // Check no existing position
      const existing = await getPositionByMarketId(bet.marketId);
      if (existing) {
        await addLog('WARN', `Already have position for ${bet.marketId}`);
        continue;
      }

      // Calculate position size
      const size = calculatePositionSize(bet.edge, bet.confidence, config.positionSize);

      // Calculate target and stop-loss
      const targetPrice = Math.min(
        bet.fillPrice + bet.edge * config.captureRatio,
        0.99
      );
      const stopLossPrice = Math.max(bet.fillPrice * (1 - config.stopLossPercent), 0.01);

      // Create position record
      const position: BotPosition = {
        id: `pos-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        marketId: bet.marketId,
        outcome: bet.outcome,
        side: bet.side,
        entryPrice: bet.fillPrice,
        targetPrice,
        stopLossPrice,
        size,
        status: 'OPEN',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        confidence: bet.confidence,
        originalEdge: bet.edge,
        captureRatio: config.captureRatio,
      };

      // Place FOK order
      const result = await placeFOKOrder(bet.marketId, bet.side, size, bet.fillPrice);

      if (result.success && result.filled) {
        // Order filled - update position
        position.status = 'FILLED';
        position.entryOrderId = result.orderId;
        position.filledAt = new Date().toISOString();

        await addPosition(position);

        await addLog('INFO', `Position opened: ${bet.marketId}`, {
          side: bet.side,
          size,
          entryPrice: bet.fillPrice,
          targetPrice,
          stopLossPrice,
        });

        placed++;
        filled++;
      } else if (result.success && !result.filled) {
        // Order not filled (FOK rejected)
        await addLog('WARN', `FOK not filled for ${bet.marketId}`, {
          price: bet.fillPrice,
          reason: result.error,
        });
        // Don't save position - entry failed
      } else {
        // Error placing order
        const errorMsg = result.error || 'Unknown error';
        errors.push(`Buy failed for ${bet.marketId}: ${errorMsg}`);
        await addLog('ERROR', `Buy failed for ${bet.marketId}`, { error: errorMsg });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      errors.push(`Buy error for ${bet.marketId}: ${msg}`);
      await addLog('ERROR', `Buy exception for ${bet.marketId}`, { error: msg });
    }
  }

  return { success: errors.length === 0, placed, filled, errors };
}

// ==========================================
// PHASE 6: Update State & Cleanup
// ==========================================
async function phaseCleanup(
  cycleResult: CycleResult,
  errors: string[]
): Promise<{ success: boolean }> {
  try {
    await addLog('INFO', 'Phase 6 - Cleanup');

    const state = await getBotState();

    // Update cycle count
    await saveBotState({
      isRunning: false,
      cycleCount: state.cycleCount + 1,
      lastError: errors.length > 0 ? errors.join('; ') : undefined,
    });

    // Log cycle summary
    await addLog('INFO', '=== CYCLE COMPLETE ===', {
      duration: cycleResult.duration,
      newPositions: cycleResult.newPositions,
      closedPositions: cycleResult.closedPositions,
      errors: errors.length,
    });

    return { success: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Phase 6 - Cleanup failed', { error: msg });
    return { success: false };
  }
}

// ==========================================
// MAIN CYCLE EXECUTION
// ==========================================
export async function executeTradingCycle(): Promise<CycleResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let newPositions = 0;
  let closedPositions = 0;
  let betsChecked = 0;

  // Phase 1: Initialize
  const init = await phaseInitialize();
  if (!init.success) {
    errors.push(`Init failed: ${init.error}`);
    await saveBotState({ isRunning: false, lastError: init.error });
    return {
      success: false,
      timestamp: new Date().toISOString(),
      duration: Date.now() - startTime,
      newPositions: 0,
      closedPositions: 0,
      errors,
      betsChecked: 0,
    };
  }

  // Phase 2: Fetch & Filter Bets
  const fetchResult = await phaseFetchBets();
  if (!fetchResult.success) {
    errors.push(`Fetch failed: ${fetchResult.error}`);
  }
  betsChecked = fetchResult.bets.length;

  // Phase 3: Evaluate Open Positions
  const evalResult = await phaseEvaluatePositions();
  if (!evalResult.success) {
    errors.push(`Evaluate failed: ${evalResult.error}`);
  }

  // Phase 4: Execute Sells
  const sellResult = await phaseExecuteSells(evalResult.positionsToSell);
  if (!sellResult.success) {
    errors.push(...sellResult.errors);
  }
  closedPositions = sellResult.sold;

  // Phase 5: Execute Buys (only if we have slots after sells)
  const buyResult = await phaseExecuteBuys(fetchResult.bets);
  if (!buyResult.success) {
    errors.push(...buyResult.errors);
  }
  newPositions = buyResult.filled;

  // Phase 6: Cleanup
  const duration = Date.now() - startTime;
  const cycleResult: CycleResult = {
    success: errors.length === 0,
    timestamp: new Date().toISOString(),
    duration,
    newPositions,
    closedPositions,
    errors,
    betsChecked,
  };

  await phaseCleanup(cycleResult, errors);

  return cycleResult;
}

// Get cycle status
export async function getCycleStatus(): Promise<{
  isRunning: boolean;
  openPositions: number;
  totalPositions: number;
  lastPollAt?: string;
  cycleCount: number;
  totalPnl: number;
  winRate: number;
}> {
  const state = await getBotState();
  const openPositions = await getOpenPositions();

  const winRate =
    state.totalTrades > 0 ? (state.winningTrades / state.totalTrades) * 100 : 0;

  return {
    isRunning: state.isRunning,
    openPositions: openPositions.length,
    totalPositions: state.positions.length,
    lastPollAt: state.lastPollAt,
    cycleCount: state.cycleCount,
    totalPnl: state.totalPnl,
    winRate: Math.round(winRate * 100) / 100,
  };
}
