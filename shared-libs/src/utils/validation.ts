export interface BotConfig {
  minEdge: number;
  betSize: number;
  betSizePct: number;
  betSizeMode: 'fixed' | 'percent';
  edgeCaptureRatio: number;
  maxPositions: number;
  maxBetsPerCycle: number;
  scanIntervalMin: number;
  stopLossPct: number;
  maxHoldDays: number;
  maxDrawdownPct: number;
  buyEnabled: boolean;
  sellEnabled: boolean;
}

export const DEFAULT_CONFIG: BotConfig = {
  minEdge: 0.06,
  betSize: 15,
  betSizePct: 0.05,
  betSizeMode: 'percent',
  edgeCaptureRatio: 0.6,
  maxPositions: 8,
  maxBetsPerCycle: 2,
  scanIntervalMin: 15,
  stopLossPct: 0.30,
  maxHoldDays: 30,
  maxDrawdownPct: 0.50,
  buyEnabled: true,
  sellEnabled: true,
};

export function validateConfig(config: Partial<BotConfig>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (config.minEdge !== undefined && (config.minEdge < 0 || config.minEdge > 0.5)) {
    errors.push('minEdge must be between 0 and 0.5');
  }

  if (config.betSize !== undefined && (config.betSize < 1 || config.betSize > 1000)) {
    errors.push('betSize must be between $1 and $1000');
  }

  if (config.betSizePct !== undefined && (config.betSizePct < 0.01 || config.betSizePct > 0.5)) {
    errors.push('betSizePct must be between 1% and 50%');
  }

  if (config.edgeCaptureRatio !== undefined && (config.edgeCaptureRatio < 0.1 || config.edgeCaptureRatio > 1)) {
    errors.push('edgeCaptureRatio must be between 0.1 and 1');
  }

  if (config.maxPositions !== undefined && (config.maxPositions < 1 || config.maxPositions > 50)) {
    errors.push('maxPositions must be between 1 and 50');
  }

  if (config.maxBetsPerCycle !== undefined && (config.maxBetsPerCycle < 1 || config.maxBetsPerCycle > 10)) {
    errors.push('maxBetsPerCycle must be between 1 and 10');
  }

  if (config.scanIntervalMin !== undefined && (config.scanIntervalMin < 5 || config.scanIntervalMin > 1440)) {
    errors.push('scanIntervalMin must be between 5 minutes and 24 hours');
  }

  if (config.stopLossPct !== undefined && (config.stopLossPct < 0.1 || config.stopLossPct > 0.9)) {
    errors.push('stopLossPct must be between 10% and 90%');
  }

  if (config.maxHoldDays !== undefined && (config.maxHoldDays < 1 || config.maxHoldDays > 365)) {
    errors.push('maxHoldDays must be between 1 and 365');
  }

  if (config.maxDrawdownPct !== undefined && (config.maxDrawdownPct < 0.1 || config.maxDrawdownPct > 1)) {
    errors.push('maxDrawdownPct must be between 10% and 100%');
  }

  return { valid: errors.length === 0, errors };
}

export function mergeWithDefaults(config: Partial<BotConfig>): BotConfig {
  return {
    ...DEFAULT_CONFIG,
    ...config,
  };
}

export function isPrivateKeyValid(key: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(key);
}

export function isAddressValid(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function isRpcUrlValid(url: string): boolean {
  try {
    new URL(url);
    return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('wss://');
  } catch {
    return false;
  }
}
