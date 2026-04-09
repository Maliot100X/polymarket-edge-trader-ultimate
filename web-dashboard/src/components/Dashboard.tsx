import React, { useState, useEffect, useCallback } from 'react';
import { 
  TrendingUp, 
  Wallet, 
  Target, 
  Activity, 
  RefreshCw,
  BarChart3,
  PieChart,
  Zap
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import EdgeCard from './EdgeCard';
import PositionCard from './PositionCard';
import type { 
  Portfolio, 
  EdgeOpportunity, 
  Position, 
  CycleHistory,
  PnLDataPoint,
  EdgeDistribution 
} from '../types';
import { apiClient, mockData } from '../api/client';

const Dashboard: React.FC = () => {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [edges, setEdges] = useState<EdgeOpportunity[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [cycleHistory, setCycleHistory] = useState<CycleHistory[]>([]);
  const [pnlHistory, setPnlHistory] = useState<PnLDataPoint[]>([]);
  const [edgeDistribution, setEdgeDistribution] = useState<EdgeDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'overview' | 'edges' | 'positions'>('overview');

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const formatPercent = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;

  const fetchData = useCallback(async () => {
    // Use mock data for now (will be replaced with real API calls)
    setPortfolio(mockData.portfolio());
    setEdges(mockData.edges());
    setPositions(mockData.positions());
    setCycleHistory(mockData.cycleHistory());
    setPnlHistory(mockData.pnlHistory());
    
    // Generate edge distribution
    setEdgeDistribution([
      { range: '0-5%', count: 12, executed: 3 },
      { range: '5-10%', count: 8, executed: 5 },
      { range: '10-15%', count: 5, executed: 4 },
      { range: '15%+', count: 2, executed: 2 },
    ]);
    
    setLastUpdate(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleClosePosition = async (positionId: string) => {
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setPositions(prev => prev.filter(p => p.id !== positionId));
  };

  const handleEdgeAction = (edge: EdgeOpportunity, action: 'OPEN' | 'CLOSE') => {
    console.log(`Edge ${action}:`, edge);
    // Would trigger actual trading action here
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner" />
        <span>Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Stats Overview */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon total">
            <Wallet size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-label">Total Value</span>
            <span className="stat-value">{portfolio && formatCurrency(portfolio.totalValue)}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon profit">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-label">Total P&L</span>
            <span className={`stat-value ${portfolio && portfolio.totalPnl > 0 ? 'profit' : 'loss'}`}>
              {portfolio && formatCurrency(portfolio.totalPnl)}
              <span className="stat-sub">
                ({portfolio && formatPercent(portfolio.totalPnlPercent)})
              </span>
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon daily">
            <Activity size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-label">Daily P&L</span>
            <span className={`stat-value ${portfolio && portfolio.dailyPnl > 0 ? 'profit' : 'loss'}`}>
              {portfolio && formatCurrency(portfolio.dailyPnl)}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon positions">
            <Target size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-label">Open Positions</span>
            <span className="stat-value">
              {portfolio?.openPositions || 0}
              <span className="stat-sub">/ {portfolio?.totalTrades || 0} total</span>
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon winrate">
            <BarChart3 size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-label">Win Rate</span>
            <span className="stat-value">
              {portfolio?.winRate || 0}%
              <span className="stat-sub">{portfolio?.avgHoldingTime || 0}h avg hold</span>
            </span>
          </div>
        </div>

        <div className="stat-card refresh" onClick={fetchData}>
          <div className="stat-icon refresh-icon">
            <RefreshCw size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-label">Last Update</span>
            <span className="stat-value">
              {lastUpdate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="dashboard-tabs">
        <button 
          className={`dash-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <PieChart size={16} />
          Overview & Charts
        </button>
        <button 
          className={`dash-tab ${activeTab === 'edges' ? 'active' : ''}`}
          onClick={() => setActiveTab('edges')}
        >
          <Zap size={16} />
          Edge Opportunities ({edges.length})
        </button>
        <button 
          className={`dash-tab ${activeTab === 'positions' ? 'active' : ''}`}
          onClick={() => setActiveTab('positions')}
        >
          <Target size={16} />
          Open Positions ({positions.length})
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <div className="charts-grid">
              <div className="chart-card large">
                <div className="chart-header">
                  <h3>P&L Over Time</h3>
                  <span className="chart-subtitle">30-day cumulative performance</span>
                </div>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={pnlHistory}>
                      <defs>
                        <linearGradient id="colorPnl" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis 
                        dataKey="timestamp" 
                        tickFormatter={(str) => new Date(str).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        stroke="#6b7280"
                        fontSize={12}
                      />
                      <YAxis 
                        tickFormatter={(val) => `$${(val / 1000).toFixed(1)}k`}
                        stroke="#6b7280"
                        fontSize={12}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          background: '#1f2937', 
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          fontFamily: 'JetBrains Mono'
                        }}
                        formatter={(val: number) => [`$${val.toFixed(2)}`, 'Value']}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="cumulative" 
                        stroke="#10b981" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorPnl)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="chart-card">
                <div className="chart-header">
                  <h3>Edge Distribution</h3>
                  <span className="chart-subtitle">Opportunities by magnitude</span>
                </div>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={edgeDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                      <XAxis 
                        dataKey="range" 
                        stroke="#6b7280"
                        fontSize={12}
                      />
                      <YAxis stroke="#6b7280" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          background: '#1f2937', 
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          fontFamily: 'JetBrains Mono'
                        }}
                      />
                      <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="executed" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Cycle History Table */}
            <div className="cycle-section">
              <div className="section-header">
                <h3>Recent Cycles</h3>
                <span className="section-subtitle">Last 10 execution cycles</span>
              </div>
              <div className="table-container">
                <table className="cycle-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Duration</th>
                      <th>Opportunities</th>
                      <th>Opened</th>
                      <th>Closed</th>
                      <th>P&L</th>
                      <th>Models</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cycleHistory.slice(0, 10).map((cycle) => (
                      <tr key={cycle.id}>
                        <td>{new Date(cycle.timestamp).toLocaleTimeString()}</td>
                        <td>{cycle.duration}s</td>
                        <td>{cycle.opportunitiesFound}</td>
                        <td>{cycle.positionsOpened}</td>
                        <td>{cycle.positionsClosed}</td>
                        <td className={cycle.pnl > 0 ? 'profit' : cycle.pnl < 0 ? 'loss' : ''}>
                          {formatCurrency(cycle.pnl)}
                        </td>
                        <td>{cycle.models.join(', ')}</td>
                        <td>
                          {cycle.errors.length > 0 ? (
                            <span className="status-error">Error</span>
                          ) : (
                            <span className="status-success">OK</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'edges' && (
          <div className="edges-section">
            <div className="edges-grid">
              {edges.map((edge) => (
                <EdgeCard 
                  key={edge.id} 
                  edge={edge} 
                  onAction={handleEdgeAction}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'positions' && (
          <div className="positions-section">
            <div className="positions-grid">
              {positions.map((position) => (
                <PositionCard 
                  key={position.id} 
                  position={position}
                  onClose={handleClosePosition}
                />
              ))}
            </div>
            {positions.length === 0 && (
              <div className="empty-state">
                <Target size={48} />
                <h4>No Open Positions</h4>
                <p>Active positions will appear here when edges are executed.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        .dashboard {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .dashboard-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          min-height: 400px;
          color: var(--text-secondary);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }

        .stat-card {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          transition: all var(--transition-normal);
        }

        .stat-card:hover {
          background: var(--bg-card-hover);
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }

        .stat-card.refresh {
          cursor: pointer;
        }

        .stat-card.refresh:hover {
          border-color: var(--color-info);
        }

        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .stat-icon.total {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
        }

        .stat-icon.profit {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }

        .stat-icon.daily {
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
        }

        .stat-icon.positions {
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
        }

        .stat-icon.winrate {
          background: linear-gradient(135deg, #ec4899 0%, #db2777 100%);
        }

        .stat-icon.refresh-icon {
          background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%);
        }

        .stat-card:hover .stat-icon.refresh-icon svg {
          animation: spin 0.5s ease;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .stat-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .stat-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .stat-value {
          font-size: 1.25rem;
          font-weight: 700;
          font-family: var(--font-mono);
          color: var(--text-primary);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .stat-value .stat-sub {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--text-muted);
        }

        .dashboard-tabs {
          display: flex;
          gap: 8px;
          background: rgba(31, 41, 55, 0.5);
          padding: 6px;
          border-radius: 12px;
          width: fit-content;
          border: 1px solid var(--border-color);
        }

        .dash-tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: transparent;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .dash-tab:hover {
          color: var(--text-primary);
          background: rgba(75, 85, 99, 0.3);
        }

        .dash-tab.active {
          color: white;
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
        }

        .tab-content {
          min-height: 400px;
        }

        .overview-section {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .charts-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 20px;
        }

        .chart-card {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 20px;
        }

        .chart-card.large {
          grid-row: span 1;
        }

        .chart-header {
          margin-bottom: 16px;
        }

        .chart-header h3 {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .chart-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .chart-container {
          height: 100%;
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

        .section-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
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

        .status-success {
          display: inline-flex;
          padding: 4px 10px;
          background: rgba(16, 185, 129, 0.2);
          color: var(--color-profit);
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 600;
        }

        .status-error {
          display: inline-flex;
          padding: 4px 10px;
          background: rgba(239, 68, 68, 0.2);
          color: var(--color-loss);
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 600;
        }

        .edges-section {
          animation: fadeIn 0.3s ease;
        }

        .edges-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 20px;
        }

        .positions-section {
          animation: fadeIn 0.3s ease;
        }

        .positions-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
          gap: 20px;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 80px 20px;
          color: var(--text-muted);
        }

        .empty-state h4 {
          color: var(--text-secondary);
          font-size: 1.25rem;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 1024px) {
          .charts-grid {
            grid-template-columns: 1fr;
          }

          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 768px) {
          .stats-grid {
            grid-template-columns: 1fr;
          }

          .dashboard-tabs {
            width: 100%;
            overflow-x: auto;
          }

          .dash-tab {
            white-space: nowrap;
          }

          .edges-grid,
          .positions-grid {
            grid-template-columns: 1fr;
          }

          .cycle-table {
            font-size: 0.75rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
