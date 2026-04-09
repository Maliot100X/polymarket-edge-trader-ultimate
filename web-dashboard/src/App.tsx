import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Settings, 
  FileText, 
  Activity,
  Zap
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import ConfigPanel from './components/ConfigPanel';
import LogsPanel from './components/LogsPanel';
import { apiClient } from './api/client';

type Tab = 'dashboard' | 'config' | 'logs';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isOnline, setIsOnline] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    const checkHealth = async () => {
      const response = await apiClient.healthCheck();
      setIsOnline(response.success);
      setLastUpdate(new Date());
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'config':
        return <ConfigPanel />;
      case 'logs':
        return <LogsPanel />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="container header-content">
          <div className="logo-section">
            <div className="logo-icon">
              <Zap size={28} />
            </div>
            <div className="logo-text">
              <h1>Edge Trader</h1>
              <span>Polymarket AI Arbitrage</span>
            </div>
          </div>

          <nav className="nav-tabs">
            <button
              className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </button>
            <button
              className={`nav-tab ${activeTab === 'config' ? 'active' : ''}`}
              onClick={() => setActiveTab('config')}
            >
              <Settings size={18} />
              <span>Config</span>
            </button>
            <button
              className={`nav-tab ${activeTab === 'logs' ? 'active' : ''}`}
              onClick={() => setActiveTab('logs')}
            >
              <FileText size={18} />
              <span>Logs</span>
            </button>
          </nav>

          <div className="status-section">
            <div className="status-indicator">
              <span className={`status-dot ${isOnline ? 'status-online' : 'status-offline'}`} />
              <span className="status-text">{isOnline ? 'System Online' : 'Offline'}</span>
            </div>
            <div className="last-update">
              Updated: {lastUpdate.toLocaleTimeString()}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {renderContent()}
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-content">
          <span>Edge Trader v1.0.0</span>
          <span className="footer-mono">Real-time arbitrage detection</span>
        </div>
      </footer>

      <style>{`
        .app {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .header {
          background: rgba(10, 14, 26, 0.95);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid var(--border-color);
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .header-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
        }

        .logo-section {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .logo-icon {
          width: 48px;
          height: 48px;
          background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 0 20px rgba(59, 130, 246, 0.4);
        }

        .logo-text h1 {
          font-size: 1.5rem;
          font-weight: 700;
          background: linear-gradient(135deg, #f9fafb 0%, #94a3b8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .logo-text span {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-family: var(--font-mono);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .nav-tabs {
          display: flex;
          gap: 8px;
          background: rgba(31, 41, 55, 0.5);
          padding: 6px;
          border-radius: 12px;
          border: 1px solid var(--border-color);
        }

        .nav-tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-secondary);
          background: transparent;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .nav-tab:hover {
          color: var(--text-primary);
          background: rgba(75, 85, 99, 0.3);
        }

        .nav-tab.active {
          color: white;
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
        }

        .status-section {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .status-text {
          color: var(--text-secondary);
        }

        .last-update {
          font-size: 0.75rem;
          color: var(--text-muted);
          font-family: var(--font-mono);
        }

        .main-content {
          flex: 1;
          padding: 24px 0;
        }

        .footer {
          background: var(--bg-secondary);
          border-top: 1px solid var(--border-color);
          padding: 16px 0;
        }

        .footer-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .footer-mono {
          font-family: var(--font-mono);
        }

        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            gap: 16px;
            padding: 12px 16px;
          }

          .nav-tabs {
            order: 3;
            width: 100%;
            justify-content: center;
          }

          .nav-tab {
            flex: 1;
            justify-content: center;
          }

          .nav-tab span {
            display: none;
          }

          .status-section {
            align-items: center;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
