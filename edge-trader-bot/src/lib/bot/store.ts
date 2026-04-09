// ==========================================
// Edge Trader Bot - State Persistence (Netlify Blobs)
// ==========================================

import { BotState, BotConfig, BotPosition, BotLog, LogLevel } from './types';

const BLOB_KEYS = {
  STATE: 'bot-state',
  POSITIONS: 'bot-positions',
  LOGS: 'bot-logs',
  CONFIG: 'bot-config',
};

// Default configuration
export const DEFAULT_CONFIG: BotConfig = {
  enabled: false,
  minEdge: 0.03,
  maxEdge: 0.25,
  captureRatio: 0.6,
  stopLossPercent: 0.5,
  positionSize: 10,
  maxPositions: 5,
  pollInterval: 15,
  onlyHighConfidence: true,
  autoSell: true,
  timeDecayMinutes: 240, // 4 hours
  gammaApiUrl: 'https://gamma-api.polymarket.com',
  polymarketApiUrl: 'https://clob.polymarket.com',
  truthMachineApiUrl: 'https://truthmachine.live/api/best-bets',
};

// Default state
const DEFAULT_STATE: BotState = {
  positions: [],
  config: DEFAULT_CONFIG,
  isRunning: false,
  totalTrades: 0,
  winningTrades: 0,
  losingTrades: 0,
  totalPnl: 0,
  cycleCount: 0,
};

// Local fallback for development
class LocalBlobStore {
  private data: Map<string, string> = new Map();

  async get(key: string): Promise<Blob | null> {
    const value = this.data.get(key);
    if (!value) return null;
    return new Blob([value]);
  }

  async setJSON(key: string, value: unknown): Promise<void> {
    this.data.set(key, JSON.stringify(value));
  }

  async getJSON<T>(key: string): Promise<T | null> {
    const data = this.data.get(key);
    if (!data) return null;
    try {
      return JSON.parse(data) as T;
    } catch {
      return null;
    }
  }

  async setBlob(key: string, value: Blob): Promise<void> {
    const text = await value.text();
    this.data.set(key, text);
  }

  async delete(key: string): Promise<void> {
    this.data.delete(key);
  }
}

// Helper to get blobs client (works in Netlify Functions)
async function getBlobsClient(): Promise<LocalBlobStore> {
  // In Netlify Functions, this is auto-injected
  if (process.env.NETLIFY_BLOBS_TOKEN || process.env.NETLIFY_BLOBS_CONTEXT) {
    // Dynamic import for Netlify Blobs
    const { getStore } = await import('@netlify/blobs');
    // getStore returns a Store that has get/setBlob methods
    const store = getStore({ name: 'edge-trader-bot' });
    // Wrap to match our interface
    return {
      get: store.get.bind(store),
      setJSON: async (key: string, value: unknown) => {
        await store.setBlob(key, new Blob([JSON.stringify(value)]));
      },
      getJSON: async <T>(key: string): Promise<T | null> => {
        const blob = await store.get(key);
        if (!blob) return null;
        const text = await blob.text();
        try {
          return JSON.parse(text) as T;
        } catch {
          return null;
        }
      },
      setBlob: store.setBlob.bind(store),
      delete: store.delete?.bind(store) || (async () => {}),
    } as LocalBlobStore;
  }
  // Local development fallback
  return new LocalBlobStore();
}

// Generic getJSON helper that works with both Netlify Store and local store
async function getJSON<T>(key: string): Promise<T | null> {
  const client = await getBlobsClient();
  try {
    return await client.getJSON<T>(key);
  } catch (error) {
    console.error(`Failed to getJSON for ${key}:`, error);
    return null;
  }
}

// Generic setJSON helper
async function setJSON(key: string, value: unknown): Promise<void> {
  const client = await getBlobsClient();
  try {
    await client.setJSON(key, value);
  } catch (error) {
    console.error(`Failed to setJSON for ${key}:`, error);
    throw error;
  }
}

// Get current state
export async function getBotState(): Promise<BotState> {
  try {
    const state = await getJSON<BotState>(BLOB_KEYS.STATE);
    if (state) {
      // Merge with default to ensure all fields exist
      return { ...DEFAULT_STATE, ...state };
    }
    return DEFAULT_STATE;
  } catch (error) {
    console.error('Failed to get bot state:', error);
    return DEFAULT_STATE;
  }
}

// Save state
export async function saveBotState(state: Partial<BotState>): Promise<void> {
  try {
    const currentState = await getBotState();
    const newState = { ...currentState, ...state, updatedAt: new Date().toISOString() };
    await setJSON(BLOB_KEYS.STATE, newState);
  } catch (error) {
    console.error('Failed to save bot state:', error);
    throw error;
  }
}

// Get positions
export async function getPositions(): Promise<BotPosition[]> {
  try {
    const positions = await getJSON<BotPosition[]>(BLOB_KEYS.POSITIONS);
    return positions || [];
  } catch (error) {
    console.error('Failed to get positions:', error);
    return [];
  }
}

// Save positions
export async function savePositions(positions: BotPosition[]): Promise<void> {
  try {
    await setJSON(BLOB_KEYS.POSITIONS, positions);
  } catch (error) {
    console.error('Failed to save positions:', error);
    throw error;
  }
}

// Add position
export async function addPosition(position: BotPosition): Promise<void> {
  const positions = await getPositions();
  positions.push(position);
  await savePositions(positions);
}

// Update position
export async function updatePosition(
  positionId: string,
  updates: Partial<BotPosition>
): Promise<void> {
  const positions = await getPositions();
  const index = positions.findIndex((p) => p.id === positionId);
  if (index === -1) {
    throw new Error(`Position ${positionId} not found`);
  }
  positions[index] = {
    ...positions[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  await savePositions(positions);
}

// Get config
export async function getConfig(): Promise<BotConfig> {
  try {
    // First check for environment variables
    const envConfig: Partial<BotConfig> = {
      enabled: process.env.BOT_ENABLED === 'true',
      minEdge: process.env.BOT_MIN_EDGE ? parseFloat(process.env.BOT_MIN_EDGE) : undefined,
      maxEdge: process.env.BOT_MAX_EDGE ? parseFloat(process.env.BOT_MAX_EDGE) : undefined,
      captureRatio: process.env.BOT_CAPTURE_RATIO ? parseFloat(process.env.BOT_CAPTURE_RATIO) : undefined,
      stopLossPercent: process.env.BOT_STOP_LOSS_PERCENT ? parseFloat(process.env.BOT_STOP_LOSS_PERCENT) : undefined,
      positionSize: process.env.BOT_POSITION_SIZE ? parseFloat(process.env.BOT_POSITION_SIZE) : undefined,
      maxPositions: process.env.BOT_MAX_POSITIONS ? parseInt(process.env.BOT_MAX_POSITIONS, 10) : undefined,
      pollInterval: process.env.BOT_POLL_INTERVAL ? parseInt(process.env.BOT_POLL_INTERVAL, 10) : undefined,
      onlyHighConfidence: process.env.BOT_ONLY_HIGH_CONFIDENCE === 'true',
      autoSell: process.env.BOT_AUTO_SELL === 'true',
      timeDecayMinutes: process.env.BOT_TIME_DECAY_MINUTES ? parseInt(process.env.BOT_TIME_DECAY_MINUTES, 10) : undefined,
      gammaApiUrl: process.env.GAMMA_API_URL,
      polymarketApiUrl: process.env.POLYMARKET_API_URL,
      truthMachineApiUrl: process.env.TRUTH_MACHINE_API_URL,
      apiKey: process.env.POLYMARKET_API_KEY,
      apiSecret: process.env.POLYMARKET_API_SECRET,
      passphrase: process.env.POLYMARKET_PASSPHRASE,
      privateKey: process.env.PRIVATE_KEY,
      funderAddress: process.env.FUNDER_ADDRESS,
    };

    // Filter out undefined values
    const filteredEnvConfig = Object.fromEntries(
      Object.entries(envConfig).filter(([, v]) => v !== undefined)
    ) as Partial<BotConfig>;

    const storedConfig = await getJSON<BotConfig>(BLOB_KEYS.CONFIG);

    if (storedConfig) {
      return { ...DEFAULT_CONFIG, ...storedConfig, ...filteredEnvConfig };
    }
    return { ...DEFAULT_CONFIG, ...filteredEnvConfig };
  } catch (error) {
    console.error('Failed to get config:', error);
    return DEFAULT_CONFIG;
  }
}

// Save config
export async function saveConfig(config: Partial<BotConfig>): Promise<void> {
  try {
    const currentConfig = await getConfig();
    const newConfig = { ...currentConfig, ...config };
    await setJSON(BLOB_KEYS.CONFIG, newConfig);
  } catch (error) {
    console.error('Failed to save config:', error);
    throw error;
  }
}

// Add log entry
export async function addLog(level: LogLevel, message: string, data?: Record<string, unknown>): Promise<void> {
  try {
    const logs = (await getJSON<BotLog[]>(BLOB_KEYS.LOGS)) || [];
    const log: BotLog = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };
    // Keep only last 1000 logs
    logs.push(log);
    if (logs.length > 1000) {
      logs.shift();
    }
    await setJSON(BLOB_KEYS.LOGS, logs);
  } catch (error) {
    console.error('Failed to add log:', error);
  }
}

// Get logs
export async function getLogs(limit: number = 100): Promise<BotLog[]> {
  try {
    const logs = await getJSON<BotLog[]>(BLOB_KEYS.LOGS);
    if (logs) {
      return logs.slice(-limit).reverse();
    }
    return [];
  } catch (error) {
    console.error('Failed to get logs:', error);
    return [];
  }
}

// Clear all data (for testing/reset)
export async function clearAllData(): Promise<void> {
  try {
    await Promise.all([
      setJSON(BLOB_KEYS.STATE, DEFAULT_STATE),
      setJSON(BLOB_KEYS.POSITIONS, []),
      setJSON(BLOB_KEYS.LOGS, []),
      setJSON(BLOB_KEYS.CONFIG, DEFAULT_CONFIG),
    ]);
  } catch (error) {
    console.error('Failed to clear data:', error);
    throw error;
  }
}

// Get open positions only
export async function getOpenPositions(): Promise<BotPosition[]> {
  const positions = await getPositions();
  return positions.filter(
    (p) => p.status === 'OPEN' || p.status === 'FILLED' || p.status === 'SELLING'
  );
}

// Get position by ID
export async function getPositionById(id: string): Promise<BotPosition | null> {
  const positions = await getPositions();
  return positions.find((p) => p.id === id) || null;
}

// Get position by market ID
export async function getPositionByMarketId(marketId: string): Promise<BotPosition | null> {
  const positions = await getOpenPositions();
  return positions.find((p) => p.marketId === marketId) || null;
}

// Update stats after trade
export async function updateStats(pnl: number, isWin: boolean): Promise<void> {
  const state = await getBotState();
  await saveBotState({
    totalTrades: state.totalTrades + 1,
    winningTrades: isWin ? state.winningTrades + 1 : state.winningTrades,
    losingTrades: !isWin ? state.losingTrades + 1 : state.losingTrades,
    totalPnl: state.totalPnl + pnl,
  });
}
