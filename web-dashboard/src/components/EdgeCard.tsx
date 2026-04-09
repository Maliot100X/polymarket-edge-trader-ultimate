import React from 'react';
import { Brain, ArrowUpRight, ArrowDownRight, Percent, Clock } from 'lucide-react';
import type { EdgeOpportunity } from '../types';

interface EdgeCardProps {
  edge: EdgeOpportunity;
  onAction?: (edge: EdgeOpportunity, action: 'OPEN' | 'CLOSE') => void;
}

const EdgeCard: React.FC<EdgeCardProps> = ({ edge, onAction }) => {
  const isPositiveEdge = edge.edge > 0;
  const isExecutable = Math.abs(edge.edge) > 0.05 && edge.status === 'ACTIVE';

  const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="edge-card">
      <div className="edge-header">
        <div className="edge-model">
          <Brain size={14} />
          <span>{edge.model}</span>
        </div>
        <div className={`edge-badge ${edge.status.toLowerCase()}`}>
          {edge.status}
        </div>
      </div>

      <div className="edge-market">
        <h4 className="market-name">{edge.marketName}</h4>
        <span className="market-id">{edge.marketId.slice(0, 8)}...</span>
      </div>

      <div className="edge-probabilities">
        <div className="prob-row">
          <span className="prob-label">Model</span>
          <span className="prob-value">{formatPercent(edge.modelProbability)}</span>
        </div>
        <div className="prob-row">
          <span className="prob-label">Polymarket</span>
          <span className="prob-value">{formatPercent(edge.polymarketProbability)}</span>
        </div>
      </div>

      <div className={`edge-metric ${isPositiveEdge ? 'positive' : 'negative'}`}>
        <div className="metric-value">
          {isPositiveEdge ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
          <span>{formatPercent(edge.edge)}</span>
        </div>
        <span className="metric-label">Edge</span>
      </div>

      <div className="edge-details">
        <div className="detail-item">
          <span className="detail-label">Expected Return</span>
          <span className="detail-value">{formatPercent(edge.expectedReturn / 100)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Confidence</span>
          <span className="detail-value">{formatPercent(edge.confidence)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Side</span>
          <span className={`side-badge ${edge.side.toLowerCase()}`}>{edge.side}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Time</span>
          <span className="detail-value time">{formatTime(edge.timestamp)}</span>
        </div>
      </div>

      {isExecutable && onAction && (
        <div className="edge-actions">
          <button
            className="action-btn primary"
            onClick={() => onAction(edge, 'OPEN')}
          >
            Open Position
          </button>
        </div>
      )}

      <style>{`
        .edge-card {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 20px;
          transition: all var(--transition-normal);
        }

        .edge-card:hover {
          background: var(--bg-card-hover);
          border-color: var(--border-glow);
          transform: translateY(-2px);
          box-shadow: var(--shadow-lg);
        }

        .edge-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .edge-model {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          color: var(--color-info);
          font-family: var(--font-mono);
          padding: 4px 10px;
          background: rgba(59, 130, 246, 0.15);
          border-radius: 6px;
        }

        .edge-badge {
          font-size: 0.65rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 4px 10px;
          border-radius: 4px;
        }

        .edge-badge.active {
          background: rgba(16, 185, 129, 0.2);
          color: var(--color-profit);
        }

        .edge-badge.executed {
          background: rgba(59, 130, 246, 0.2);
          color: var(--color-info);
        }

        .edge-badge.expired {
          background: rgba(107, 114, 128, 0.2);
          color: var(--text-muted);
        }

        .edge-badge.rejected {
          background: rgba(239, 68, 68, 0.2);
          color: var(--color-loss);
        }

        .edge-market {
          margin-bottom: 16px;
        }

        .market-name {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .market-id {
          font-size: 0.7rem;
          color: var(--text-muted);
          font-family: var(--font-mono);
        }

        .edge-probabilities {
          background: rgba(31, 41, 55, 0.5);
          border-radius: var(--radius-md);
          padding: 12px;
          margin-bottom: 16px;
        }

        .prob-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 4px 0;
        }

        .prob-row:first-child {
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
          margin-bottom: 8px;
        }

        .prob-label {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .prob-value {
          font-size: 0.875rem;
          font-weight: 600;
          font-family: var(--font-mono);
          color: var(--text-primary);
        }

        .edge-metric {
          display: flex;
          align-items: baseline;
          gap: 8px;
          padding: 12px;
          border-radius: var(--radius-md);
          margin-bottom: 16px;
        }

        .edge-metric.positive {
          background: rgba(16, 185, 129, 0.15);
        }

        .edge-metric.negative {
          background: rgba(239, 68, 68, 0.15);
        }

        .metric-value {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 1.5rem;
          font-weight: 700;
          font-family: var(--font-mono);
        }

        .edge-metric.positive .metric-value {
          color: var(--color-profit);
        }

        .edge-metric.negative .metric-value {
          color: var(--color-loss);
        }

        .metric-label {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .edge-details {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
          margin-bottom: 16px;
        }

        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .detail-label {
          font-size: 0.65rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .detail-value {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-primary);
          font-family: var(--font-mono);
        }

        .detail-value.time {
          color: var(--text-secondary);
        }

        .side-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 600;
          width: fit-content;
        }

        .side-badge.yes {
          background: rgba(16, 185, 129, 0.2);
          color: var(--color-profit);
        }

        .side-badge.no {
          background: rgba(239, 68, 68, 0.2);
          color: var(--color-loss);
        }

        .edge-actions {
          display: flex;
          gap: 8px;
        }

        .action-btn {
          flex: 1;
          padding: 10px 16px;
          border-radius: var(--radius-md);
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
          border: none;
        }

        .action-btn.primary {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: white;
        }

        .action-btn.primary:hover {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          box-shadow: 0 0 15px rgba(16, 185, 129, 0.4);
        }
      `}</style>
    </div>
  );
};

export default EdgeCard;
