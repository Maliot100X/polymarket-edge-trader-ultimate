import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Download, 
  Trash2, 
  Search, 
  Filter,
  AlertCircle,
  Info,
  AlertTriangle,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Copy
} from 'lucide-react';
import type { LogEntry, CycleHistory } from '../types';
import { mockData } from '../api/client';

const LogsPanel: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [cycleHistory, setCycleHistory] = useState<CycleHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR'>('ALL');
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Generate mock logs
  const generateMockLogs = (): LogEntry[] => {
    const levels: LogEntry['level'][] = ['INFO', 'INFO', 'INFO', 'WARN', 'INFO', 'ERROR', 'INFO'];
    const messages = [
      'Starting cycle execution',
      'Fetching markets from Polymarket API',
      'Querying Claude model for predictions',
      'GPT-4 model returned high confidence prediction',
      'Edge detected: BTC >$100k (7.3% edge)',
      'Opening position: YES at $0.65',
      'Position opened successfully: pos-12345',
      'Checking stop-loss on open positions',
      'Position pos-12345 approaching take profit',
      'Skipping market: insufficient edge (2.1%)',
      'DeepSeek model timeout - retrying',
      'Cycle completed: 3 edges found, 1 position opened',
      'API rate limit approaching, throttling requests',
      'Closing position pos-67890: stop loss triggered',
      'Portfolio P&L updated: +$450 today',
      'Consensus model disagreement, skipping trade',
      'WebSocket connection established',
      'Market odds updated for Trump Wins 2024',
      'Rebalancing portfolio based on new edges',
      'Daily report generated and saved',
    ];

    const logs: LogEntry[] = [];
    const now = Date.now();
    
    for (let i = 0; i < 50; i++) {
      const level = levels[Math.floor(Math.random() * levels.length)];
      logs.push({
        timestamp: new Date(now - i * 60000).toISOString(),
        level,
        message: messages[Math.floor(Math.random() * messages.length)],
        context: Math.random() > 0.7 ? {
          marketId: `market-${Math.floor(Math.random() * 100)}`,
          edge: (Math.random() * 20).toFixed(2),
          model: ['Claude', 'GPT-4', 'DeepSeek', 'Perplexity'][Math.floor(Math.random() * 4)],
        } : undefined,
      });
    }
    
    return logs;
  };

  useEffect(() => {
    // Load initial data
    setLogs(generateMockLogs());
    setCycleHistory(mockData.cycleHistory());
    setLoading(false);

    // Simulate real-time log updates
    const interval = setInterval(() => {
      setLogs(prev => {
        const newLog: LogEntry = {
          timestamp: new Date().toISOString(),
          level: Math.random() > 0.9 ? 'WARN' : Math.random() > 0.95 ? 'ERROR' : 'INFO',
          message: ['Cycle completed', 'Edge detected', 'Position updated', 'Model prediction received'][Math.floor(Math.random() * 4)],
        };
        return [newLog, ...prev].slice(0, 100); // Keep last 100 logs
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (autoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (log.context && JSON.stringify(log.context).toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLevel = filterLevel === 'ALL' || log.level === filterLevel;
    return matchesSearch && matchesLevel;
  });

  const getLevelIcon = (level: LogEntry['level']) => {
    switch (level) {
      case 'INFO':
        return <Info size={16} className="level-icon info" />;
      case 'WARN':
        return <AlertTriangle size={16} className="level-icon warn" />;
      case 'ERROR':
        return <AlertCircle size={16} className="level-icon error" />;
      default:
        return <Info size={16} className="level-icon info" />;
    }
  };

  const getLevelClass = (level: LogEntry['level']) => {
    switch (level) {
      case 'INFO':
        return 'log-info';
      case 'WARN':
        return 'log-warn';
      case 'ERROR':
        return 'log-error';
      default:
        return 'log-info';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const handleExport = () => {
    const data = {
      logs,
      cycleHistory,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `edge-trader-logs-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all logs?')) {
      setLogs([]);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (loading) {
    return (
      <div className="logs-loading">
        <div className="spinner" />
        <span>Loading logs...</span>
      </div>
    );
  }

  return (
    <div className="logs-panel">
      {/* Header */}
      <div className="logs-header">
        <div className="header-title">
          <FileText size={24} />
          <div>
            <h2>System Logs</h2>
            <p>Real-time execution logs and cycle history</p>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} />
            Export
          </button>
          <button className="btn btn-danger" onClick={handleClear}>
            <Trash2 size={16} />
            Clear
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="logs-filters">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input"
          />
        </div>
        <div className="filter-group">
          <Filter size={16} />
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value as any)}
            className="input select"
          >
            <option value="ALL">All Levels</option>
            <option value="INFO">Info</option>
            <option value="WARN">Warning</option>
            <option value="ERROR">Error</option>
          </select>
        </div>
        <div className="auto-scroll-toggle">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            Auto-scroll
          </label>
        </div>
      </div>

      {/* Stats */}
      <div className="logs-stats">
        <div className="stat-item">
          <span className="stat-value">{logs.length}</span>
          <span className="stat-label">Total Logs</span>
        </div>
        <div className="stat-item info">
          <span className="stat-value">{logs.filter(l => l.level === 'INFO').length}</span>
          <span className="stat-label">Info</span>
        </div>
        <div className="stat-item warn">
          <span className="stat-value">{logs.filter(l => l.level === 'WARN').length}</span>
          <span className="stat-label">Warnings</span>
        </div>
        <div className="stat-item error">
          <span className="stat-value">{logs.filter(l => l.level === 'ERROR').length}</span>
          <span className="stat-label">Errors</span>
        </div>
      </div>

      {/* Logs List */}
      <div className="logs-container">
        <div className="logs-list">
          {filteredLogs.length === 0 ? (
            <div className="empty-logs">
              <FileText size={48} />
              <p>No logs matching your filters</p>
            </div>
          ) : (
            filteredLogs.map((log, index) => (
              <div
                key={index}
                className={`log-entry ${getLevelClass(log.level)} ${expandedLog === `${index}` ? 'expanded' : ''}`}
                onClick={() => setExpandedLog(expandedLog === `${index}` ? null : `${index}`)}
              >
                <div className="log-main">
                  {getLevelIcon(log.level)}
                  <span className="log-time">
                    <Clock size={12} />
                    {formatTimestamp(log.timestamp)}
                  </span>
                  <span className="log-message">{log.message}</span>
                  {log.context && (
                    <div className="expand-icon">
                      {expandedLog === `${index}` ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </div>
                  )}
                </div>
                {expandedLog === `${index}` && log.context && (
                  <div className="log-context">
                    <pre>{JSON.stringify(log.context, null, 2)}</pre>
                    <button 
                      className="copy-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyToClipboard(JSON.stringify(log.context, null, 2));
                      }}
                    >
                      <Copy size={14} />
                      Copy
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>
      </div>

      {/* Cycle History */}
      <div className="cycle-section">
        <div className="section-header">
          <h3>Cycle History</h3>
          <span>Recent execution cycles</span>
        </div>
        <div className="cycle-table-container">
          <table className="cycle-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Duration</th>
                <th>Edges Found</th>
                <th>Opened</th>
                <th>Closed</th>
                <th>P&L</th>
                <th>Models Used</th>
              </tr>
            </thead>
            <tbody>
              {cycleHistory.map((cycle) => (
                <tr key={cycle.id}>
                  <td>{new Date(cycle.timestamp).toLocaleTimeString()}</td>
                  <td>{cycle.duration}s</td>
                  <td>{cycle.opportunitiesFound}</td>
                  <td>{cycle.positionsOpened}</td>
                  <td>{cycle.positionsClosed}</td>
                  <td className={cycle.pnl > 0 ? 'profit' : cycle.pnl < 0 ? 'loss' : ''}>
                    {cycle.pnl > 0 ? '+' : ''}${cycle.pnl.toFixed(0)}
                  </td>
                  <td>
                    <div className="model-tags">
                      {cycle.models.map(m => (
                        <span key={m} className="model-tag">{m}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        .logs-panel {
          display: flex;
          flex-direction: column;
          gap: 20px;
          animation: fadeIn 0.3s ease;
        }

        .logs-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          min-height: 400px;
          color: var(--text-secondary);
        }

        .logs-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
        }

        .header-title {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .header-title svg {
          color: var(--color-info);
        }

        .header-title h2 {
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .header-title p {
          font-size: 0.875rem;
          color: var(--text-muted);
        }

        .header-actions {
          display: flex;
          gap: 12px;
        }

        .logs-filters {
          display: flex;
          align-items: center;
          gap: 16px;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 16px 20px;
        }

        .search-box {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .search-box svg {
          color: var(--text-muted);
        }

        .search-box .input {
          flex: 1;
          border: none;
          background: transparent;
          padding: 0;
        }

        .filter-group {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .filter-group svg {
          color: var(--text-muted);
        }

        .filter-group .input {
          width: 140px;
        }

        .auto-scroll-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          padding-left: 16px;
          border-left: 1px solid var(--border-color);
        }

        .toggle-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          color: var(--text-secondary);
          cursor: pointer;
        }

        .toggle-label input {
          accent-color: var(--color-info);
        }

        .logs-stats {
          display: flex;
          gap: 24px;
          padding: 0 8px;
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .stat-item .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          font-family: var(--font-mono);
          color: var(--text-primary);
        }

        .stat-item.info .stat-value {
          color: var(--color-info);
        }

        .stat-item.warn .stat-value {
          color: var(--color-neutral);
        }

        .stat-item.error .stat-value {
          color: var(--color-loss);
        }

        .stat-item .stat-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .logs-container {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          max-height: 400px;
          overflow: hidden;
        }

        .logs-list {
          height: 400px;
          overflow-y: auto;
          padding: 8px;
        }

        .log-entry {
          border-bottom: 1px solid var(--border-color);
          cursor: pointer;
          transition: background var(--transition-fast);
        }

        .log-entry:last-child {
          border-bottom: none;
        }

        .log-entry:hover {
          background: rgba(31, 41, 55, 0.5);
        }

        .log-main {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
        }

        .level-icon {
          flex-shrink: 0;
        }

        .level-icon.info {
          color: var(--color-info);
        }

        .level-icon.warn {
          color: var(--color-neutral);
        }

        .level-icon.error {
          color: var(--color-loss);
        }

        .log-time {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.75rem;
          color: var(--text-muted);
          font-family: var(--font-mono);
          flex-shrink: 0;
          width: 80px;
        }

        .log-message {
          flex: 1;
          font-size: 0.875rem;
          color: var(--text-primary);
          font-family: var(--font-mono);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .log-entry.expanded .log-message {
          white-space: normal;
        }

        .expand-icon {
          color: var(--text-muted);
        }

        .log-context {
          padding: 0 16px 16px 52px;
          position: relative;
        }

        .log-context pre {
          background: rgba(10, 14, 26, 0.8);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          padding: 12px;
          font-size: 0.75rem;
          font-family: var(--font-mono);
          color: var(--text-secondary);
          overflow-x: auto;
        }

        .copy-btn {
          position: absolute;
          top: 8px;
          right: 24px;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 4px;
          font-size: 0.7rem;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .copy-btn:hover {
          background: var(--border-color);
          color: var(--text-primary);
        }

        .empty-logs {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 80px 20px;
          color: var(--text-muted);
        }

        .cycle-section {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 20px;
        }

        .section-header {
          margin-bottom: 16px;
        }

        .section-header h3 {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .section-header span {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .cycle-table-container {
          overflow-x: auto;
        }

        .cycle-table {
          width: 100%;
        }

        .cycle-table th {
          text-align: left;
          padding: 12px 16px;
          font-size: 0.7rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 1px solid var(--border-color);
        }

        .cycle-table td {
          padding: 12px 16px;
          font-size: 0.875rem;
          color: var(--text-primary);
          font-family: var(--font-mono);
          border-bottom: 1px solid var(--border-color);
        }

        .cycle-table tr:hover td {
          background: rgba(31, 41, 55, 0.5);
        }

        .model-tags {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .model-tag {
          padding: 2px 8px;
          background: rgba(59, 130, 246, 0.15);
          color: var(--color-info);
          border-radius: 4px;
          font-size: 0.7rem;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 768px) {
          .logs-header {
            flex-direction: column;
            gap: 16px;
            align-items: flex-start;
          }

          .logs-filters {
            flex-direction: column;
            align-items: stretch;
          }

          .auto-scroll-toggle {
            padding-left: 0;
            border-left: none;
            padding-top: 16px;
            border-top: 1px solid var(--border-color);
          }

          .logs-stats {
            flex-wrap: wrap;
            justify-content: center;
          }

          .log-main {
            flex-wrap: wrap;
          }

          .log-message {
            width: 100%;
            order: 3;
          }
        }
      `}</style>
    </div>
  );
};

export default LogsPanel;
