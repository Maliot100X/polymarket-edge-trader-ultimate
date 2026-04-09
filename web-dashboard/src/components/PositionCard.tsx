import React, { useState } from 'react';
import { 
  Target, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Clock, 
  Brain,
  X,
  AlertTriangle
} from 'lucide-react';
import type { Position } from '../types';

interface PositionCardProps {
  position: Position;
  onClose?: (positionId: string) => void;
}

const PositionCard: React.FC<PositionCardProps> = ({ position, onClose }) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const isProfitable = position.pnl > 0;
  const pnlPercentColor = isProfitable ? 'var(--color-profit)' : 'var(--color-loss)';
  
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      signDisplay: 'always',
    }).format(value);
  };

  const formatPercent = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h ago`;
    if (hours > 0) return `${hours}h ago`;
    return 'Just now';
  };

  const handleClose = async () => {
    if (!onClose) return;
    setIsClosing(true);
    try {
      await onClose(position.id);
    } finally {
      setIsClosing(false);
      setShowConfirm(false);
    }
  };

  return (
    <div className={`position-card ${isProfitable ? 'profitable' : 'losing'}`}>
      <div className="position-header">
        <div className="position-info">
          <h4 className="market-name">{position.marketName}</h4>
          <div className="position-meta">
            <span className={`side-badge ${position.side.toLowerCase()}`}>
              {position.side}
            </span>
            <span className="model-badge">
              <Brain size={12} />
              {position.model}
            </span>
          </div>
        </div>
        <div className="position-status">
          <span className={`status-badge ${position.status.toLowerCase()}`}>
            {position.status}
          </span>
        </div>
      </div>

      <div className="pnl-section">
        <div className="pnl-main">
          <span className="pnl-amount" style={{ color: pnlPercentColor }}>
            {isProfitable ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
            {formatCurrency(position.pnl)}
          </span>
          <span className="pnl-percent" style={{ color: pnlPercentColor }}>
            {formatPercent(position.pnlPercent)}
          </span>
        </div>
      </div>

      <div className="position-details">
        <div className="detail-row">
          <div className="detail-item">
            <span className="detail-label">Entry Price</span>
            <span className="detail-value">${position.entryPrice.toFixed(3)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Current</span>
            <span className="detail-value" style={{ color: position.currentPrice > position.entryPrice ? 'var(--color-profit)' : 'var(--color-loss)' }}>
              ${position.currentPrice.toFixed(3)}
            </span>
          </div>
        </div>

        <div className="detail-row">
          <div className="detail-item">
            <span className="detail-label">Quantity</span>
            <span className="detail-value">{position.quantity} shares</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Entry Time</span>
            <span className="detail-value">
              <Clock size={12} />
              {formatTime(position.entryTime)}
            </span>
          </div>
        </div>

        <div className="price-levels">
          <div className="level-row">
            <span className="level-label">Take Profit</span>
            <div className="level-bar">
              <div 
                className="level-progress profit"
                style={{ width: `${Math.max(0, Math.min(100, (position.currentPrice - position.entryPrice) / (position.takeProfit - position.entryPrice) * 100))}%` }}
              />
            </div>
            <span className="level-value">${position.takeProfit.toFixed(3)}</span>
          </div>
          <div className="level-row">
            <span className="level-label">Stop Loss</span>
            <div className="level-bar">
              <div 
                className="level-progress loss"
                style={{ width: `${Math.max(0, Math.min(100, (position.entryPrice - position.currentPrice) / (position.entryPrice - position.stopLoss) * 100))}%` }}
              />
            </div>
            <span className="level-value">${position.stopLoss.toFixed(3)}</span>
          </div>
        </div>
      </div>

      {position.status === 'OPEN' && onClose && (
        <div className="position-actions">
          {showConfirm ? (
            <div className="confirm-section">
              <span className="confirm-text">
                <AlertTriangle size={14} />
                Close position?
              </span>
              <div className="confirm-buttons">
                <button 
                  className="btn-cancel"
                  onClick={() => setShowConfirm(false)}
                  disabled={isClosing}
                >
                  Cancel
                </button>
                <button 
                  className="btn-confirm"
                  onClick={handleClose}
                  disabled={isClosing}
                >
                  {isClosing ? 'Closing...' : 'Confirm'}
                </button>
              </div>
            </div>
          ) : (
            <button 
              className="close-btn"
              onClick={() => setShowConfirm(true)}
            >
              <X size={16} />
              Close Position
            </button>
          )}
        </div>
      )}

      <style>{`
        .position-card {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 20px;
          transition: all var(--transition-normal);
          position: relative;
          overflow: hidden;
        }

        .position-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 4px;
          height: 100%;
          transition: all var(--transition-normal);
        }

        .position-card.profitable::before {
          background: linear-gradient(to bottom, var(--color-profit), var(--color-profit-light));
        }

        .position-card.losing::before {
          background: linear-gradient(to bottom, var(--color-loss), var(--color-loss-light));
        }

        .position-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-lg);
        }

        .position-card.profitable:hover {
          border-color: rgba(16, 185, 129, 0.4);
          box-shadow: 0 0 30px rgba(16, 185, 129, 0.15);
        }

        .position-card.losing:hover {
          border-color: rgba(239, 68, 68, 0.4);
          box-shadow: 0 0 30px rgba(239, 68, 68, 0.15);
        }

        .position-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
          padding-left: 12px;
        }

        .market-name {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 8px;
        }

        .position-meta {
          display: flex;
          gap: 8px;
        }

        .side-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
        }

        .side-badge.yes {
          background: rgba(16, 185, 129, 0.2);
          color: var(--color-profit);
        }

        .side-badge.no {
          background: rgba(239, 68, 68, 0.2);
          color: var(--color-loss);
        }

        .model-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 10px;
          background: rgba(59, 130, 246, 0.15);
          color: var(--color-info);
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 500;
        }

        .status-badge {
          font-size: 0.65rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          padding: 4px 10px;
          border-radius: 4px;
        }

        .status-badge.open {
          background: rgba(16, 185, 129, 0.2);
          color: var(--color-profit);
        }

        .status-badge.closing {
          background: rgba(245, 158, 11, 0.2);
          color: var(--color-neutral);
        }

        .status-badge.closed {
          background: rgba(107, 114, 128, 0.2);
          color: var(--text-muted);
        }

        .pnl-section {
          background: rgba(31, 41, 55, 0.5);
          border-radius: var(--radius-md);
          padding: 16px;
          margin-bottom: 16px;
          margin-left: 12px;
        }

        .pnl-main {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
        }

        .pnl-amount {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 1.75rem;
          font-weight: 700;
          font-family: var(--font-mono);
        }

        .pnl-percent {
          font-size: 1rem;
          font-weight: 600;
          font-family: var(--font-mono);
        }

        .position-details {
          margin-left: 12px;
        }

        .detail-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 12px;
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
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .price-levels {
          background: rgba(10, 14, 26, 0.5);
          border-radius: var(--radius-md);
          padding: 12px;
          margin-top: 12px;
        }

        .level-row {
          display: grid;
          grid-template-columns: 70px 1fr 60px;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .level-row:last-child {
          margin-bottom: 0;
        }

        .level-label {
          font-size: 0.65rem;
          color: var(--text-muted);
        }

        .level-bar {
          height: 6px;
          background: rgba(75, 85, 99, 0.3);
          border-radius: 3px;
          overflow: hidden;
        }

        .level-progress {
          height: 100%;
          border-radius: 3px;
          transition: width 0.5s ease;
        }

        .level-progress.profit {
          background: linear-gradient(90deg, var(--color-profit), var(--color-profit-light));
        }

        .level-progress.loss {
          background: linear-gradient(90deg, var(--color-loss), var(--color-loss-light));
        }

        .level-value {
          font-size: 0.75rem;
          font-family: var(--font-mono);
          color: var(--text-secondary);
          text-align: right;
        }

        .position-actions {
          margin-top: 16px;
          margin-left: 12px;
        }

        .close-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px;
          background: rgba(239, 68, 68, 0.15);
          color: var(--color-loss);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: var(--radius-md);
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .close-btn:hover {
          background: rgba(239, 68, 68, 0.25);
          border-color: var(--color-loss);
          box-shadow: 0 0 15px rgba(239, 68, 68, 0.2);
        }

        .confirm-section {
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: rgba(245, 158, 11, 0.1);
          border: 1px solid rgba(245, 158, 11, 0.3);
          border-radius: var(--radius-md);
          padding: 12px;
        }

        .confirm-text {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          color: var(--color-neutral);
          font-weight: 500;
        }

        .confirm-buttons {
          display: flex;
          gap: 8px;
        }

        .confirm-buttons button {
          flex: 1;
          padding: 8px 16px;
          border-radius: var(--radius-sm);
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          border: none;
          transition: all var(--transition-fast);
        }

        .btn-cancel {
          background: rgba(75, 85, 99, 0.5);
          color: var(--text-secondary);
        }

        .btn-cancel:hover {
          background: rgba(75, 85, 99, 0.7);
          color: var(--text-primary);
        }

        .btn-confirm {
          background: var(--color-loss);
          color: white;
        }

        .btn-confirm:hover {
          background: var(--color-loss-light);
          box-shadow: 0 0 15px rgba(239, 68, 68, 0.3);
        }

        .confirm-buttons button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default PositionCard;
