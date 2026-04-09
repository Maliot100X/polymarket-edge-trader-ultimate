import { NetlifyExtension } from "@netlify/sdk";
import { buildEventHandler } from "./build-event-handler.js";
import { deploymentHook } from "./deployment-hook.js";
import { surfaceHandler } from "./ui/surface.js";

/**
 * Polymarket Edge Trader Netlify Extension
 * 
 * This extension provides:
 * - Pre-build validation of required environment variables
 * - Post-deployment Telegram notifications
 * - Dashboard UI for bot status and controls
 */

const extension = new NetlifyExtension({
  name: "polymarket-edge-trader",
  description: "Edge Trader bot integration for Netlify - build validation, deployment notifications, and dashboard controls",
  version: "1.0.0",
});

// Register build event handler
extension.addBuildEventHandler("onPreBuild", buildEventHandler);

// Register deployment hook
extension.addBuildEventHandler("onSuccess", deploymentHook);

// Register UI surface for Netlify dashboard
extension.addSurface("/admin/surface", surfaceHandler);

// Export for Netlify SDK
export { extension };
export default extension;
