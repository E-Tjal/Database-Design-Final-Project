import React, { useState, useEffect } from 'react';

export default function Header({ activeView, machinesSummary }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hasWarning = machinesSummary?.some(m => m.status === 'Warning');

  const viewTitles = {
    overview: 'Equipment Overview',
    alerts:   'Alerts Management',
    analytics: 'Anomaly Analytics',
  };

  const formattedTime = time.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  const formattedDate = time.toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
  });

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-title">{viewTitles[activeView]}</div>
      </div>

      <div className="header-right">
        <div className={`system-status-badge ${hasWarning ? 'warning' : ''}`}>
          <span className="status-dot" />
          {hasWarning ? 'Warning Detected' : 'All Systems Normal'}
        </div>
        <div className="header-datetime">
          <span className="time">{formattedTime}</span>
          <span className="date">{formattedDate}</span>
        </div>
      </div>
    </header>
  );
}
