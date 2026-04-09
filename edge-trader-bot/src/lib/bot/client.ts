// ==========================================
// Edge Trader Bot - Polymarket CLOB Client
// ==========================================

import { OrderRequest, OrderResult, MarketInfo } from './types';
import { getConfig, addLog } from './store';

// Dynamic import of CLOB client (ESM module in CommonJS context)
async function getClobClient() {
  const { ClobClient } = await import('@polymarket/clob-client');
  return ClobClient;
}

// Get wallet from private key
async function getWallet() {
  const { Wallet } = await import('@ethersproject/wallet');
  const config = await getConfig();
  if (!config.privateKey) {
    throw new Error('Private key not configured');
  }
  return new Wallet(config.privateKey);
}

// Initialize CLOB client
async function initClient() {
  const config = await getConfig();
  const ClobClient = await getClobClient();
  const wallet = await getWallet();

  // Import required types
  const { Chain } = await import('@polymarket/clob-client');

  const host = config.polymarketApiUrl || 'https://clob.polymarket.com';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const creds: any = {
    key: config.apiKey || '',
    secret: config.apiSecret || '',
    passphrase: config.passphrase || '',
  };

  const client = new ClobClient(
    host,
    Chain.POLYGON,
    wallet,
    creds
  );

  return client;
}

// Check if client is properly configured
export async function isClientConfigured(): Promise<boolean> {
  const config = await getConfig();
  return !!(
    config.privateKey &&
    config.funderAddress &&
    config.apiKey &&
    config.apiSecret &&
    config.passphrase
  );
}

// Get API credentials status
export async function getClientStatus(): Promise<{
  configured: boolean;
  hasPrivateKey: boolean;
  hasFunderAddress: boolean;
  hasApiKey: boolean;
  hasApiSecret: boolean;
  hasPassphrase: boolean;
}> {
  const config = await getConfig();
  return {
    configured: await isClientConfigured(),
    hasPrivateKey: !!config.privateKey,
    hasFunderAddress: !!config.funderAddress,
    hasApiKey: !!config.apiKey,
    hasApiSecret: !!config.apiSecret,
    hasPassphrase: !!config.passphrase,
  };
}

// Get market info from Polymarket
export async function getMarketInfo(marketId: string): Promise<MarketInfo | null> {
  try {
    const config = await getConfig();
    const response = await fetch(`${config.gammaApiUrl}/markets/${marketId}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    return {
      id: data.id || marketId,
      slug: data.slug || '',
      question: data.question || '',
      description: data.description,
      active: data.active !== false,
      closed: data.closed === true,
      outcomes: data.outcomes || ['YES', 'NO'],
      outcomePrices: data.outcomePrices,
    };
  } catch (error) {
    await addLog('ERROR', 'Failed to fetch market info', {
      marketId,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

// Get current market price
export async function getMarketPrice(marketId: string, side: 'YES' | 'NO'): Promise<number | null> {
  try {
    const client = await initClient();

    // Get the best price for the side using getOrderBook
    const book = await client.getOrderBook(marketId);
    if (!book) return null;

    if (side === 'YES' && book.bids && book.bids.length > 0) {
      return parseFloat(book.bids[0].price);
    } else if (side === 'NO' && book.asks && book.asks.length > 0) {
      return parseFloat(book.asks[0].price);
    }

    return null;
  } catch (error) {
    await addLog('ERROR', 'Failed to get market price', {
      marketId,
      side,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

// Place a FOK (Fill-or-Kill) order
export async function placeFOKOrder(
  marketId: string,
  side: 'YES' | 'NO',
  size: number,
  price: number
): Promise<OrderResult> {
  try {
    await addLog('INFO', 'Placing FOK order', { marketId, side, size, price });

    const client = await initClient();
    const { Side, OrderType } = await import('@polymarket/clob-client');

    // Build the order
    const order = await client.createOrder({
      tokenID: marketId,
      side: side === 'YES' ? Side.BUY : Side.SELL,
      size,
      price,
    });

    // Post the order with FOK type
    const response = await client.postOrder(order, OrderType.FOK);

    if (response.success) {
      await addLog('INFO', 'FOK order placed successfully', {
        marketId,
        side,
        orderId: response.orderID,
      });
      return {
        success: true,
        orderId: response.orderID,
        filled: response.filled === true,
        filledSize: response.taken,
        filledPrice: price,
      };
    } else {
      // Order not filled (FOK rejected)
      await addLog('WARN', 'FOK order not filled', {
        marketId,
        side,
        price,
        reason: response.errorMsg || 'No fill available',
      });
      return {
        success: true,
        filled: false,
        error: response.errorMsg || 'Order not filled',
      };
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Failed to place FOK order', {
      marketId,
      side,
      price,
      error: errorMsg,
    });
    return {
      success: false,
      filled: false,
      error: errorMsg,
    };
  }
}

// Place order (generic)
export async function placeOrder(request: OrderRequest): Promise<OrderResult> {
  if (request.type === 'FOK') {
    return placeFOKOrder(request.marketId, request.side, request.size, request.price);
  }

  // For other order types, use GTC
  try {
    await addLog('INFO', 'Placing GTC order', {
      marketId: request.marketId,
      side: request.side,
      size: request.size,
      price: request.price,
    });

    const client = await initClient();
    const { Side, OrderType } = await import('@polymarket/clob-client');

    const order = await client.createOrder({
      tokenID: request.marketId,
      side: request.side === 'YES' ? Side.BUY : Side.SELL,
      size: request.size,
      price: request.price,
    });

    const response = await client.postOrder(order, OrderType.GTC);

    if (response.success) {
      await addLog('INFO', 'GTC order placed', {
        marketId: request.marketId,
        orderId: response.orderID,
      });
      return {
        success: true,
        orderId: response.orderID,
        filled: response.filled === true,
        filledSize: response.taken,
        filledPrice: request.price,
      };
    } else {
      return {
        success: false,
        filled: false,
        error: response.errorMsg || 'Order failed',
      };
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Failed to place order', {
      marketId: request.marketId,
      error: errorMsg,
    });
    return {
      success: false,
      filled: false,
      error: errorMsg,
    };
  }
}

// Cancel an order
export async function cancelOrder(orderId: string): Promise<boolean> {
  try {
    const client = await initClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (client as any).cancelOrder(orderId);
    await addLog('INFO', 'Order cancelled', { orderId });
    return true;
  } catch (error) {
    await addLog('ERROR', 'Failed to cancel order', {
      orderId,
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

// Get open orders
export async function getOpenOrders(): Promise<string[]> {
  try {
    const client = await initClient();
    const orders = await client.getOpenOrders();
    return orders.map((o: { id: string }) => o.id);
  } catch (error) {
    await addLog('ERROR', 'Failed to get open orders', {
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

// Get balance
export async function getBalance(): Promise<{ usdc: number; positions: number }> {
  try {
    const client = await initClient();
    const { AssetType } = await import('@polymarket/clob-client');

    // Get USDC balance using the correct property name
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const usdcBalance = await (client as any).getBalanceAllowance({
      asset_type: AssetType.COLLATERAL,
      token: 'USDC',
    });

    return {
      usdc: parseFloat((usdcBalance as unknown as { balance: string }).balance || '0'),
      positions: 0, // Would need separate call for positions
    };
  } catch (error) {
    await addLog('ERROR', 'Failed to get balance', {
      error: error instanceof Error ? error.message : String(error),
    });
    return { usdc: 0, positions: 0 };
  }
}

// Sell position (market order or limit)
export async function sellPosition(
  marketId: string,
  side: 'YES' | 'NO', // Side to sell (opposite of position)
  size: number,
  price?: number // If not provided, market sell
): Promise<OrderResult> {
  try {
    await addLog('INFO', 'Selling position', { marketId, side, size, price });

    const client = await initClient();
    const { Side, OrderType } = await import('@polymarket/clob-client');

    // If price specified, use limit order, otherwise try to get best price
    const sellPrice = price || (await getMarketPrice(marketId, side));
    if (!sellPrice) {
      return {
        success: false,
        filled: false,
        error: 'Could not determine sell price',
      };
    }

    const order = await client.createOrder({
      tokenID: marketId,
      side: side === 'YES' ? Side.BUY : Side.SELL,
      size,
      price: sellPrice,
    });

    const response = await client.postOrder(order, OrderType.FOK);

    if (response.success) {
      await addLog('INFO', 'Sell order executed', {
        marketId,
        side,
        price: sellPrice,
        orderId: response.orderID,
        filled: response.filled,
      });
      return {
        success: true,
        orderId: response.orderID,
        filled: response.filled === true,
        filledSize: response.taken,
        filledPrice: sellPrice,
      };
    } else {
      return {
        success: false,
        filled: false,
        error: response.errorMsg || 'Sell failed',
      };
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    await addLog('ERROR', 'Failed to sell position', {
      marketId,
      side,
      error: errorMsg,
    });
    return {
      success: false,
      filled: false,
      error: errorMsg,
    };
  }
}
