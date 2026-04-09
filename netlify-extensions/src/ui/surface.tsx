import React from "react";
import { renderToString } from "react-dom/server";
import type { SurfaceHandler } from "@netlify/sdk";
import { getStore } from "@netlify/blobs";

/**
 * UI Surface Components for Netlify Dashboard
 * 
 * Provides a panel showing:
 * - Bot status (active/inactive)
 * - Current positions count
 * - Last cycle timestamp
 * - Quick action buttons (run cycle, force sell)
 */

// Types
interface Position {
  id: string;
  market: string;
  side: string;
  size: string;
  entry: number;
  current?: number;
  unrealizedPnl?: number;
}

interface BotState {
  positions: Position[];
  lastCycleTime: string;
  active: boolean;
  apiConnected?: boolean;
  stats?: {
    totalTrades: number;
    winningTrades: number;
    pnl: number;
  };
  config?: {
    priceMotionThreshold: number;
    tradeSizeUsdc: number;
    timeframeHours: number;
  };
}

interface SurfaceProps {
  state: BotState | null;
  error: string | null;
  siteId: string;
}

// Component Styles
const styles = {
  container: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: "24px",
    maxWidth: "800px",
  },
  header: {
    display: "flex",
    "justify-content": "space-between",
    "align-items": "center",
    "margin-bottom": "24px",
    "border-bottom": "1px solid #e0e0e0",
    "padding-bottom": "16px",
  },
  title: {
    margin: 0,
    "font-size": "24px",
    "font-weight": 600,
    color: "#1a1a1a",
  },
  badge: {
    padding: "4px 12px",
    "border-radius": "16px",
    "font-size": "12px",
    "font-weight": 600,
    "text-transform": "uppercase",
  },
  badgeActive: {
    "background-color": "#d4edda",
    color: "#155724",
  },
  badgeInactive: {
    "background-color": "#f8d7da",
    color: "#721c24",
  },
  grid: {
    display: "grid",
    "grid-template-columns": "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
    "margin-bottom": "24px",
  },
  card: {
    "background-color": "#f8f9fa",
    "border-radius": "8px",
    padding: "16px",
    "border-left": "4px solid #00ad9f",
  },
  cardLabel: {
    "font-size": "12px",
    color: "#666",
    "text-transform": "uppercase",
    "letter-spacing": "0.5px",
    "margin-bottom": "4px",
  },
  cardValue: {
    "font-size": "28px",
    "font-weight": 700,
    color: "#1a1a1a",
    margin: 0,
  },
  cardSubtext: {
    "font-size": "12px",
    color: "#888",
    "margin-top": "4px",
  },
  actions: {
    display: "flex",
    gap: "12px",
    "margin-bottom": "24px",
    "flex-wrap": "wrap",
  },
  button: {
    padding: "10px 20px",
    "border-radius": "6px",
    border: "none",
    "font-size": "14px",
    "font-weight": 600,
    cursor: "pointer",
    "text-decoration": "none",
    display: "inline-flex",
    "align-items": "center",
    gap: "6px",
    transition: "opacity 0.2s",
  },
  buttonPrimary: {
    "background-color": "#00ad9f",
    color: "white",
  },
  buttonDanger: {
    "background-color": "#dc3545",
    color: "white",
  },
  buttonSecondary: {
    "background-color": "#6c757d",
    color: "white",
  },
  buttonOutline: {
    "background-color": "transparent",
    color: "#00ad9f",
    border: "2px solid #00ad9f",
  },
  section: {
    "background-color": "#fff",
    border: "1px solid #e0e0e0",
    "border-radius": "8px",
    padding: "16px",
    "margin-bottom": "16px",
  },
  sectionTitle: {
    "font-size": "16px",
    "font-weight": 600,
    color: "#1a1a1a",
    margin: "0 0 12px 0",
  },
  table: {
    width: "100%",
    "border-collapse": "collapse",
    "font-size": "14px",
  },
  th: {
    "text-align": "left",
    padding: "8px",
    "border-bottom": "1px solid #e0e0e0",
    color: "#666",
    "font-weight": 600,
  },
  td: {
    padding: "8px",
    "border-bottom": "1px solid #f0f0f0",
  },
  profit: {
    color: "#28a745",
    "font-weight": 600,
  },
  loss: {
    color: "#dc3545",
    "font-weight": 600,
  },
  error: {
    "background-color": "#f8d7da",
    color: "#721c24",
    padding: "16px",
    "border-radius": "8px",
    "margin-bottom": "16px",
  },
  empty: {
    "text-align": "center",
    color: "#888",
    padding: "32px",
  },
  info: {
    "background-color": "#d1ecf1",
    color: "#0c5460",
    padding: "12px",
    "border-radius": "6px",
    "font-size": "13px",
  },
};

// Components
function StatusBadge({ active }: { active: boolean }) {
  const style = active 
    ? { ...styles.badge, ...styles.badgeActive }
    : { ...styles.badge, ...styles.badgeInactive };
  
  return <span style={style}>{active ? "Active" : "Inactive"}</span>;
}

function MetricCard({ 
  label, 
  value, 
  subtext 
}: { 
  label: string; 
  value: string | number; 
  subtext?: string;
}) {
  return (
    <div style={styles.card}>
      <div style={styles.cardLabel}>{label}</div>
      <div style={styles.cardValue}>{value}</div>
      {subtext && <div style={styles.cardSubtext}>{subtext}</div>}
    </div>
  );
}

function PositionsTable({ positions }: { positions: Position[] }) {
  if (positions.length === 0) {
    return (
      <div style={styles.empty}>
        No active positions
      </div>
    );
  }

  return (
    <table style={styles.table}>
      <thead>
        <tr>
          <th style={styles.th}>Market</th>
          <th style={styles.th}>Side</th>
          <th style={styles.th}>Size</th>
          <th style={styles.th}>Entry</th>
          <th style={styles.th}>Unrealized PnL</th>
        </tr>
      </thead>
      <tbody>
        {positions.map((pos) => (
          <tr key={pos.id}>
            <td style={styles.td}>{pos.market}</td>
            <td style={styles.td}>
              <span style={{ 
                color: pos.side === "YES" ? "#28a745" : "#dc3545",
                fontWeight: 600,
              }}>
                {pos.side}
              </span>
            </td>
            <td style={styles.td}>{pos.size}</td>
            <td style={styles.td}>{pos.entry.toFixed(3)}¢</td>
            <td style={styles.td}>
              {pos.unrealizedPnl !== undefined && (
                <span style={pos.unrealizedPnl >= 0 ? styles.profit : styles.loss}>
                  {pos.unrealizedPnl >= 0 ? "+" : ""}
                  {pos.unrealizedPnl.toFixed(2)} USDC
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function QuickActions({ siteId, state }: { siteId: string; state: BotState | null }) {
  const apiUrl = `/api/trigger`;
  
  return (
    <div style={styles.actions}>
      <button 
        style={{ ...styles.button, ...styles.buttonPrimary }}
        onclick={`fetch('${apiUrl}', {method: 'POST', headers: {'x-action': 'run-cycle'}}).then(() => alert('Cycle triggered!'))`}
      >
        ▶ Run Cycle
      </button>
      <button 
        style={{ ...styles.button, ...styles.buttonDanger }}
        onclick={`if(confirm('Force sell all positions?')) fetch('${apiUrl}', {method: 'POST', headers: {'x-action': 'force-sell'}}).then(() => alert('Force sell triggered!'))`}
      >
        ⚡ Force Sell All
      </button>
      <a 
        href={`/admin/telegram-bot`}
        style={{ ...styles.button, ...styles.buttonSecondary }}
      >
        📱 Bot Logs
      </a>
      <a 
        href={`/.netlify/functions/state`}
        target="_blank"
        style={{ ...styles.button, ...styles.buttonOutline }}
      >
        📊 Raw State
      </a>
    </div>
  );
}

function Dashboard({ state, error, siteId }: SurfaceProps) {
  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.error}>
          <strong>Error loading bot state:</strong> {error}
        </div>
        <p style={styles.info}>
          Ensure the Edge Trader bot has been initialized and has stored state in Netlify Blobs.
        </p>
      </div>
    );
  }

  if (!state) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>Edge Trader</h1>
          <StatusBadge active={false} />
        </div>
        <div style={styles.empty}>
          <p>Bot state not found</p>
          <p style={{ fontSize: "13px", color: "#888" }}>
            The bot may not have been initialized yet.
          </p>
        </div>
      </div>
    );
  }

  const lastCycle = state.lastCycleTime 
    ? new Date(state.lastCycleTime).toLocaleString()
    : "Never";

  const winRate = state.stats && state.stats.totalTrades > 0
    ? ((state.stats.winningTrades / state.stats.totalTrades) * 100).toFixed(1)
    : "0.0";

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Edge Trader Dashboard</h1>
        <StatusBadge active={state.active} />
      </div>

      <div style={styles.grid}>
        <MetricCard 
          label="Positions" 
          value={state.positions?.length || 0} 
          subtext="Active trades"
        />
        <MetricCard 
          label="Last Cycle" 
          value={lastCycle.split(",")[0]} 
          subtext={lastCycle.split(",")[1] || "Never run"}
        />
        <MetricCard 
          label="Win Rate" 
          value={`${winRate}%`} 
          subtext={state.stats ? `${state.stats.winningTrades}/${state.stats.totalTrades} trades` : "No trades yet"}
        />
        <MetricCard 
          label="Total PnL" 
          value={`${state.stats?.pnl?.toFixed(2) || "0.00"} USDC`} 
          subtext={state.stats?.pnl && state.stats.pnl >= 0 ? "🟢 Profit" : "🔴 Loss"}
        />
      </div>

      <h2 style={styles.sectionTitle}>Quick Actions</h2>
      <QuickActions siteId={siteId} state={state} />

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Active Positions</h3>
        <PositionsTable positions={state.positions || []} />
      </div>

      {state.config && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>Bot Configuration</h3>
          <div style={{ fontSize: "13px", color: "#666" }}>
            <p>Price Motion Threshold: {state.config.priceMotionThreshold}%</p>
            <p>Trade Size: {state.config.tradeSizeUsdc} USDC</p>
            <p>Timeframe: {state.config.timeframeHours} hours</p>
          </div>
        </div>
      )}

      <div style={{ ...styles.info, marginTop: "24px" }}>
        <strong>Site ID:</strong> {siteId} | 
        <strong> API:</strong> {state.apiConnected ? "🟢 Connected" : "🔴 Disconnected"} |
        <strong> Extension:</strong> v1.0.0
      </div>
    </div>
  );
}

/**
 * Surface handler for Netlify SDK
 */
export const surfaceHandler: SurfaceHandler = async (req, context) => {
  const siteId = process.env.SITE_ID || "unknown";
  
  let state: BotState | null = null;
  let error: string | null = null;

  try {
    // Fetch bot state from Netlify Blobs
    const store = getStore({
      name: "edge-trader-state",
      siteID: siteId,
      token: process.env.NETLIFY_BLOBS_TOKEN,
    });

    state = await store.get("bot-state", { type: "json" }) as BotState | null;
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
    console.error("Failed to fetch bot state:", error);
  }

  // Render React component to HTML
  const html = renderToString(
    <Dashboard state={state} error={error} siteId={siteId} />
  );

  return new Response(
    `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Edge Trader - Netlify Dashboard</title>
  <style>
    * { box-sizing: border-box; }
    body { 
      margin: 0; 
      background: #f5f5f5;
      min-height: 100vh;
    }
    button:hover { opacity: 0.9; }
    button:active { transform: translateY(1px); }
  </style>
</head>
<body>
  <div id="root">${html}</div>
  <script>
    // Client-side interactivity could be added here
    console.log('Edge Trader Dashboard loaded');
  </script>
</body>
</html>`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/html",
        "Cache-Control": "no-cache",
      },
    }
  );
};
