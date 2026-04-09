import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  RotateCcw, 
  AlertCircle,
  Check,
  DollarSign,
  Percent,
  Clock,
  ToggleLeft,
  ToggleRight,
  Brain
} from 'lucide-react';
import type { StrategyConfig } from '../types';
import { apiClient, mockData } from '../api/client';

const AVAILABLE_MODELS = ['Claude', 'GPT-4', 'DeepSeek', 'Perplexity', 'Consensus'];

const ConfigPanel: React.FC = () => {
  const [config, setConfig] = useState<StrategyConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    // Mock config for development
    const mockConfig: StrategyConfig = {
      minEdge: 0.05,
      maxPositionSize: 1000,
      maxPositions: 10,
      stopLoss: 0.15,
      takeProfit: 0.25,
      enableAutoTrade: false,
      selectedModels: ['Claude', 'GPT-4', 'DeepSeek'],
      maxConcurrentPerMarket: 1,
      cooldownMinutes: 30,
    };
    setConfig(mockConfig);
    setLoading(false);
  };

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setMessage({ type: 'success', text: 'Configuration saved successfully!' });
    setHasChanges(false);
    setSaving(false);
    
    setTimeout(() => setMessage(null), 3000);
  };

  const handleReset = () => {
    loadConfig();
    setHasChanges(false);
    setMessage({ type: 'success', text: 'Configuration reset to defaults' });
    setTimeout(() => setMessage(null), 3000);
  };

  const updateField = <K extends keyof StrategyConfig>(
    field: K, 
    value: StrategyConfig[K]
  ) => {
    if (!config) return;
    setConfig({ ...config, [field]: value });
    setHasChanges(true);
  };

  const toggleModel = (model: string) => {
    if (!config) return;
    const newModels = config.selectedModels.includes(model)
      ? config.selectedModels.filter(m => m !== model)
      : [...config.selectedModels, model];
    updateField('selectedModels', newModels);
  };

  if (loading) {
    return (
      <div className="config-loading">
        <div className="spinner" />
        <span>Loading configuration...</span>
      </div>
    );
  }

  if (!config) return null;

  return (
    <div className="config-panel">
      <div className="config-header">
        <div className="header-title">
          <Settings size={24} />
          <div>
            <h2>Strategy Configuration</h2>
            <p>Customize trading parameters and model selection</p>
          </div>
        </div>
        <div className="header-actions">
          {hasChanges && (
            <span className="unsaved-badge">
              <AlertCircle size={14} />
              Unsaved changes
            </span>
          )}
          <button 
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={saving}
          >
            <RotateCcw size={16} />
            Reset
          </button>
          <button 
            className="btn btn-primary"
            onClick={handleSave}
            disabled={saving || !hasChanges}
          >
            {saving ? (
              <>
                <div className="spinner-small" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>

      {message && (
        <div className={`message ${message.type}`}>
          {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      <div className="config-grid">
        {/* Edge Detection Settings */}
        <div className="config-card">
          <div className="card-header">
            <div className="card-icon detection">
              <Percent size={18} />
            </div>
            <div>
              <h3>Edge Detection</h3>
              <p>Thresholds for identifying opportunities</p>
            </div>
          </div>
          <div className="config-fields">
            <div className="field-group">
              <label>Minimum Edge Required</label>
              <div className="input-with-icon">
                <Percent size={16} />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="0.5"
                  value={(config.minEdge * 100).toFixed(0)}
                  onChange={(e) => updateField('minEdge', parseFloat(e.target.value) / 100)}
                  className="input"
                />
                <span className="input-suffix">%</span>
              </div>
              <span className="field-hint">Minimum edge to consider an opportunity</span>
            </div>

            <div className="field-group">
              <label>Cooldown Between Trades</label>
              <div className="input-with-icon">
                <Clock size={16} />
                <input
                  type="number"
                  min="5"
                  max="240"
                  value={config.cooldownMinutes}
                  onChange={(e) => updateField('cooldownMinutes', parseInt(e.target.value))}
                  className="input"
                />
                <span className="input-suffix">min</span>
              </div>
              <span className="field-hint">Minimum time before re-entering same market</span>
            </div>

            <div className="field-group">
              <label>Max Concurrent Per Market</label>
              <input
                type="number"
                min="1"
                max="5"
                value={config.maxConcurrentPerMarket}
                onChange={(e) => updateField('maxConcurrentPerMarket', parseInt(e.target.value))}
                className="input"
              />
              <span className="field-hint">Maximum positions in same market simultaneously</span>
            </div>
          </div>
        </div>

        {/* Risk Management */}
        <div className="config-card">
          <div className="card-header">
            <div className="card-icon risk">
              <DollarSign size={18} />
            </div>
            <div>
              <h3>Risk Management</h3>
              <p>Position sizing and stop settings</p>
            </div>
          </div>
          <div className="config-fields">
            <div className="field-group">
              <label>Maximum Position Size</label>
              <div className="input-with-icon">
                <DollarSign size={16} />
                <input
                  type="number"
                  step="100"
                  min="100"
                  max="10000"
                  value={config.maxPositionSize}
                  onChange={(e) => updateField('maxPositionSize', parseFloat(e.target.value))}
                  className="input"
                />
              </div>
              <span className="field-hint">Maximum dollar value per position</span>
            </div>

            <div className="field-group">
              <label>Maximum Open Positions</label>
              <input
                type="number"
                min="1"
                max="50"
                value={config.maxPositions}
                onChange={(e) => updateField('maxPositions', parseInt(e.target.value))}
                className="input"
              />
              <span className="field-hint">Total positions allowed at once</span>
            </div>

            <div className="field-group">
              <label>Stop Loss</label>
              <div className="input-with-icon">
                <Percent size={16} />
                <input
                  type="number"
                  step="1"
                  min="5"
                  max="50"
                  value={(config.stopLoss * 100).toFixed(0)}
                  onChange={(e) => updateField('stopLoss', parseFloat(e.target.value) / 100)}
                  className="input"
                />
                <span className="input-suffix">%</span>
              </div>
              <span className="field-hint">Auto-close position at this loss</span>
            </div>

            <div className="field-group">
              <label>Take Profit</label>
              <div className="input-with-icon">
                <Percent size={16} />
                <input
                  type="number"
                  step="1"
                  min="5"
                  max="100"
                  value={(config.takeProfit * 100).toFixed(0)}
                  onChange={(e) => updateField('takeProfit', parseFloat(e.target.value) / 100)}
                  className="input"
                />
                <span className="input-suffix">%</span>
              </div>
              <span className="field-hint">Auto-close position at this profit</span>
            </div>
          </div>
        </div>

        {/* Model Selection */}
        <div className="config-card full-width">
          <div className="card-header">
            <div className="card-icon models">
              <Brain size={18} />
            </div>
            <div>
              <h3>AI Models</h3>
              <p>Select which prediction models to use</p>
            </div>
          </div>
          <div className="models-grid">
            {AVAILABLE_MODELS.map((model) => (
              <div
                key={model}
                className={`model-card ${config.selectedModels.includes(model) ? 'selected' : ''}`}
                onClick={() => toggleModel(model)}
              >
                <div className="model-checkbox">
                  {config.selectedModels.includes(model) ? (
                    <div className="checkbox-checked">
                      <Check size={14} />
                    </div>
                  ) : (
                    <div className="checkbox-unchecked" />
                  )}
                </div>
                <div className="model-info">
                  <span className="model-name">{model}</span>
                  <span className="model-desc">
                    {model === 'Claude' && 'Anthropic Claude 3.5 Sonnet'}
                    {model === 'GPT-4' && 'OpenAI GPT-4 Turbo'}
                    {model === 'DeepSeek' && 'DeepSeek Coder V2'}
                    {model === 'Perplexity' && 'Perplexity Online LLM'}
                    {model === 'Consensus' && 'Aggregate of all models'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Automation Settings */}
        <div className="config-card full-width">
          <div className="card-header">
            <div className="card-icon auto">
              {config.enableAutoTrade ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
            </div>
            <div>
              <h3>Automation</h3>
              <p>Configure automatic trading behavior</p>
            </div>
          </div>
          <div className="automation-section">
            <div 
              className={`automation-toggle ${config.enableAutoTrade ? 'enabled' : ''}`}
              onClick={() => updateField('enableAutoTrade', !config.enableAutoTrade)}
            >
              <div className="toggle-track">
                <div className="toggle-thumb" />
              </div>
              <div className="toggle-labels">
                <span className="toggle-label">Auto-Trading</span>
                <span className="toggle-status">
                  {config.enableAutoTrade ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
            
            {config.enableAutoTrade && (
              <div className="automation-warning">
                <AlertCircle size={16} />
                <span>
                  Auto-trading is enabled. The system will automatically open positions 
                  when edges are detected above the threshold. Monitor your positions regularly.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .config-panel {
          display: flex;
          flex-direction: column;
          gap: 24px;
          animation: fadeIn 0.3s ease;
        }

        .config-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          min-height: 400px;
          color: var(--text-secondary);
        }

        .config-header {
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
          align-items: center;
          gap: 12px;
        }

        .unsaved-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          background: rgba(245, 158, 11, 0.15);
          color: var(--color-neutral);
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .spinner-small {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        .message {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 20px;
          border-radius: var(--radius-md);
          font-size: 0.875rem;
          animation: slideIn 0.3s ease;
        }

        .message.success {
          background: rgba(16, 185, 129, 0.15);
          color: var(--color-profit);
          border: 1px solid rgba(16, 185, 129, 0.3);
        }

        .message.error {
          background: rgba(239, 68, 68, 0.15);
          color: var(--color-loss);
          border: 1px solid rgba(239, 68, 68, 0.3);
        }

        .config-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .config-card {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
        }

        .config-card.full-width {
          grid-column: span 2;
        }

        .card-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid var(--border-color);
        }

        .card-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .card-icon.detection {
          background: rgba(139, 92, 246, 0.2);
          color: #8b5cf6;
        }

        .card-icon.risk {
          background: rgba(239, 68, 68, 0.2);
          color: #ef4444;
        }

        .card-icon.models {
          background: rgba(59, 130, 246, 0.2);
          color: #3b82f6;
        }

        .card-icon.auto {
          background: rgba(16, 185, 129, 0.2);
          color: #10b981;
        }

        .card-header h3 {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .card-header p {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .config-fields {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .field-group label {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-secondary);
        }

        .input-with-icon {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-with-icon svg {
          position: absolute;
          left: 12px;
          color: var(--text-muted);
        }

        .input-with-icon .input {
          padding-left: 40px;
        }

        .input-suffix {
          position: absolute;
          right: 12px;
          color: var(--text-muted);
          font-size: 0.875rem;
          pointer-events: none;
        }

        .field-hint {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .models-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 12px;
        }

        .model-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: rgba(31, 41, 55, 0.5);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .model-card:hover {
          border-color: var(--text-muted);
          background: rgba(31, 41, 55, 0.8);
        }

        .model-card.selected {
          border-color: var(--color-info);
          background: rgba(59, 130, 246, 0.1);
        }

        .model-checkbox {
          flex-shrink: 0;
        }

        .checkbox-checked {
          width: 20px;
          height: 20px;
          background: var(--color-info);
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }

        .checkbox-unchecked {
          width: 20px;
          height: 20px;
          border: 2px solid var(--border-color);
          border-radius: 4px;
        }

        .model-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .model-name {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .model-desc {
          font-size: 0.7rem;
          color: var(--text-muted);
        }

        .automation-section {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .automation-toggle {
          display: flex;
          align-items: center;
          gap: 16px;
          cursor: pointer;
          padding: 8px;
          border-radius: var(--radius-md);
          transition: background var(--transition-fast);
        }

        .automation-toggle:hover {
          background: rgba(31, 41, 55, 0.5);
        }

        .toggle-track {
          width: 48px;
          height: 24px;
          background: var(--border-color);
          border-radius: 12px;
          position: relative;
          transition: background var(--transition-fast);
        }

        .automation-toggle.enabled .toggle-track {
          background: var(--color-profit);
        }

        .toggle-thumb {
          width: 20px;
          height: 20px;
          background: white;
          border-radius: 50%;
          position: absolute;
          top: 2px;
          left: 2px;
          transition: transform var(--transition-fast);
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }

        .automation-toggle.enabled .toggle-thumb {
          transform: translateX(24px);
        }

        .toggle-labels {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .toggle-label {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--text-primary);
        }

        .toggle-status {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .automation-toggle.enabled .toggle-status {
          color: var(--color-profit);
        }

        .automation-warning {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          background: rgba(245, 158, 11, 0.1);
          border: 1px solid rgba(245, 158, 11, 0.3);
          border-radius: var(--radius-md);
          color: var(--color-neutral);
          font-size: 0.875rem;
          animation: fadeIn 0.3s ease;
        }

        .automation-warning svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }

        @media (max-width: 768px) {
          .config-grid {
            grid-template-columns: 1fr;
          }

          .config-card.full-width {
            grid-column: span 1;
          }

          .config-header {
            flex-direction: column;
            gap: 16px;
            align-items: flex-start;
          }

          .header-actions {
            width: 100%;
            justify-content: flex-end;
          }

          .models-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default ConfigPanel;
