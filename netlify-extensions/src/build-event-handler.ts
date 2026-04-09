import type { BuildEventContext } from "@netlify/sdk";

/**
 * Build Event Handler - Pre-build validation
 * 
 * Validates that all required environment variables are present
 * before allowing the build to proceed. This prevents deployments
 * with missing configuration.
 */

interface ValidationResult {
  valid: boolean;
  missing: string[];
  warnings: string[];
}

// Required environment variables for Edge Trader
const REQUIRED_ENV_VARS = [
  "NETLIFY_BLOBS_TOKEN",
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_CHAT_ID",
];

// Optional but recommended environment variables
const RECOMMENDED_ENV_VARS = [
  "POLYMARKET_API_KEY",
  "POLYMARKET_API_SECRET",
  "CLOB_API_ENDPOINT",
  "PRICE_MOTION_THRESHOLD",
  "TRADE_SIZE_USDC",
  "TIMEFRAME_HOURS",
  "SUPPRESS_MS",
];

/**
 * Validate environment variables
 */
function validateEnvironment(): ValidationResult {
  const missing: string[] = [];
  const warnings: string[] = [];

  // Check required vars
  for (const envVar of REQUIRED_ENV_VARS) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  // Check recommended vars
  for (const envVar of RECOMMENDED_ENV_VARS) {
    if (!process.env[envVar]) {
      warnings.push(`Optional ${envVar} not set - using defaults`);
    }
  }

  return {
    valid: missing.length === 0,
    missing,
    warnings,
  };
}

/**
 * Build event handler for onPreBuild
 */
export async function buildEventHandler(context: BuildEventContext): Promise<void> {
  console.log("🔧 Edge Trader Extension: Running pre-build validation...");

  const validation = validateEnvironment();

  // Log warnings
  if (validation.warnings.length > 0) {
    for (const warning of validation.warnings) {
      console.warn(`⚠️  ${warning}`);
    }
  }

  // Fail build if required vars missing
  if (!validation.valid) {
    console.error("❌ Edge Trader Extension: Missing required environment variables:");
    for (const envVar of validation.missing) {
      console.error(`   - ${envVar}`);
    }
    console.error("");
    console.error("Please set these environment variables in your Netlify site settings.");
    console.error("See: https://docs.netlify.com/environment-variables/overview/");
    
    throw new Error(
      `Edge Trader Extension: Missing required environment variables: ${validation.missing.join(", ")}`
    );
  }

  console.log("✅ Edge Trader Extension: Pre-build validation passed!");
  console.log(`   - ${REQUIRED_ENV_VARS.length} required variables present`);
  console.log(`   - ${RECOMMENDED_ENV_VARS.length - validation.warnings.length}/${RECOMMENDED_ENV_VARS.length} recommended variables set`);

  // Add build metadata
  context.utils.status.show({
    title: "Edge Trader Extension",
    summary: "Pre-build validation passed",
    text: `Required env vars: ${REQUIRED_ENV_VARS.length}/${REQUIRED_ENV_VARS.length}\nRecommended: ${RECOMMENDED_ENV_VARS.length - validation.warnings.length}/${RECOMMENDED_ENV_VARS.length}`,
  });
}
