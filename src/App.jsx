import React, { useState, useEffect } from 'react';
import './index.css';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OverviewView from './views/OverviewView';
import AlertsView from './views/AlertsView';
import AnalyticsView from './views/AnalyticsView';
import FloatingAIWidget from './components/FloatingAIWidget';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    this.setState({ info });
    console.error("ErrorBoundary caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', color: 'red', background: '#fee', margin: '1rem', borderRadius: '8px' }}>
          <h2>Something went wrong.</h2>
          <details style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
            {this.state.error && this.state.error.toString()}
            <br />
            {this.state.info && this.state.info.componentStack}
          </details>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState('overview');
  const [machinesSummary, setMachinesSummary] = useState([]);
  const [alertCount, setAlertCount] = useState(0);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [machinesRes, alertsRes] = await Promise.all([
          fetch('http://localhost:5000/api/equipment/summary'),
          fetch('http://localhost:5000/api/alerts')
        ]);
        
        if (machinesRes.ok) setMachinesSummary(await machinesRes.json());
        if (alertsRes.ok) {
          const alerts = await alertsRes.json();
          setAlertCount(alerts.length);
        }
      } catch (err) {
        console.error("Failed to fetch app data", err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000); // Poll every 5s
    return () => clearInterval(interval);
  }, []);

  const renderView = () => {
    switch (activeView) {
      case 'overview':  return <OverviewView />;
      case 'alerts':    return <AlertsView />;
      case 'analytics': return (
        <ErrorBoundary>
          <AnalyticsView />
        </ErrorBoundary>
      );
      default:          return <OverviewView />;
    }
  };

  return (
    <div className={`app-shell ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        machinesSummary={machinesSummary}
        alertCount={alertCount}
        isSidebarCollapsed={isSidebarCollapsed}
        setIsSidebarCollapsed={setIsSidebarCollapsed}
      />
      <Header activeView={activeView} machinesSummary={machinesSummary} />
      <main className="main-content">
        {renderView()}
      </main>
      <FloatingAIWidget />
    </div>
  );
}
