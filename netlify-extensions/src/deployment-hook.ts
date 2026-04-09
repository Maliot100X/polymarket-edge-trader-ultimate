import type { BuildEventContext } from "@netlify/sdk";
import { getStore } from "@netlify/blobs";

/**
 * Deployment Hook - Post-deployment notifications
 * 
 * Sends Telegram notification when deployment succeeds,
 * including bot status from Netlify Blobs.
 */

interface BotState {
  positions: Array<{
    id: string;
    market: string;
    side: string;
    size: string;
    entry: number;
  }>;
  lastCycleTime: string;
  active: boolean;
  stats?: {
    totalTrades: number;
    winningTrades: number;
    pnl: number;
  };
}

interface TelegramPayload {
  chat_id: string;
  text: string;
  parse_mode: "Markdown" | "HTML";
  disable_notification?: boolean;
}

/**
 * Send Telegram notification
 */
async function sendTelegramNotification(
  botToken: string,
  chatId: string,
  message: string,
  silent = false
): Promise<boolean> {
  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const payload: TelegramPayload = {
      chat_id: chatId,
      text: message,
      parse_mode: "Markdown",
      disable_notification: silent,
    };

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`Telegram API error: ${response.status} - ${error}`);
      return false;
    }

    console.log("✅ Telegram notification sent successfully");
    return true;
  } catch (error) {
    console.error("Failed to send Telegram notification:", error);
    return false;
  }
}

/**
 * Fetch bot state from Netlify Blobs
 */
async function getBotState(): Promise<BotState | null> {
  try {
    const store = getStore({
      name: "edge-trader-state",
      siteID: process.env.SITE_ID,
      token: process.env.NETLIFY_BLOBS_TOKEN,
    });

    const state = await store.get("bot-state", { type: "json" });
    return state as BotState | null;
  } catch (error) {
    console.warn("Could not fetch bot state from Blobs:", error);
    return null;
  }
}

/**
 * Format deployment message
 */
function formatDeploymentMessage(
  deployUrl: string,
  siteName: string,
  botState: BotState | null
): string {
  const timestamp = new Date().toISOString();
  const shortUrl = deployUrl.replace("https://", "");

  let message = `🚀 *Deployment Successful*\n\n`;
  message += `*Site:* \`${siteName}\`\n`;
  message += `*URL:* [${shortUrl}](${deployUrl})\n`;
  message += `*Time:* ${timestamp}\n\n`;

  if (botState) {
    const positionsCount = botState.positions?.length || 0;
    const activeStatus = botState.active ? "🟢 Active" : "🔴 Inactive";
    const lastCycle = botState.lastCycleTime 
      ? new Date(botState.lastCycleTime).toLocaleString()
      : "Never";

    message += `*Bot Status:*\n`;
    message += `Status: ${activeStatus}\n`;
    message += `Positions: \`${positionsCount}\`\n`;
    message += `Last Cycle: \`${lastCycle}\`\n`;

    if (botState.stats) {
      const winRate = botState.stats.totalTrades > 0
        ? ((botState.stats.winningTrades / botState.stats.totalTrades) * 100).toFixed(1)
        : "0";
      message += `Win Rate: \`${winRate}%\`\n`;
      message += `PnL: \`${botState.stats.pnl.toFixed(2)} USDC\`\n`;
    }
  } else {
    message += `*Bot Status:* No state data available\n`;
  }

  message += `\n_Edge Trader Extension v1.0.0_`;

  return message;
}

/**
 * Deployment hook handler for onSuccess
 */
export async function deploymentHook(context: BuildEventContext): Promise<void> {
  console.log("📦 Edge Trader Extension: Running post-deployment hook...");

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const deployUrl = process.env.DEPLOY_URL || process.env.DEPLOY_PRIME_URL || "https://example.com";
  const siteName = process.env.SITE_NAME || "Edge Trader";

  if (!botToken || !chatId) {
    console.warn("⚠️  Telegram credentials not configured, skipping notification");
    context.utils.status.show({
      title: "Edge Trader Extension",
      summary: "Deployment hook ran (no notification)",
      text: "Telegram credentials not configured",
    });
    return;
  }

  // Fetch bot state
  const botState = await getBotState();

  // Format and send message
  const message = formatDeploymentMessage(deployUrl, siteName, botState);
  const suppressNotification = process.env.SUPPRESS_MS === "true";

  const success = await sendTelegramNotification(
    botToken,
    chatId,
    message,
    suppressNotification
  );

  if (success) {
    context.utils.status.show({
      title: "Edge Trader Extension",
      summary: "Deployment notification sent",
      text: `Telegram notification sent to chat ${chatId}`,
    });
  } else {
    context.utils.status.show({
      title: "Edge Trader Extension",
      summary: "Deployment notification failed",
      text: "Failed to send Telegram notification - check logs",
    });
  }

  console.log("✅ Edge Trader Extension: Post-deployment hook complete");
}
