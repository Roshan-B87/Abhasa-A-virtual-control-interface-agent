export default function StatusCard({ isActive, stats }) {
  // Confidence is already a percentage (0-100)
  const confidence = stats.confidence || 0;
  const confidenceColor = 
    confidence >= 80 ? '#34d399' :
    confidence >= 50 ? '#fbbf24' : '#9ca3af';

  return (
    <div className="status-card">
      <div className="status-header">
        <div className="status-left">
          <div className={`status-dot ${isActive ? 'active' : 'inactive'}`}></div>
          <span className="status-text">
            {isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
        <span className={`status-badge ${isActive ? 'live' : 'offline'}`}>
          {isActive ? '● LIVE' : '○ OFFLINE'}
        </span>
      </div>

      <div className="stats-grid">
        <div className="stat-item">
          <p className="stat-value">{stats.hands || 0}</p>
          <p className="stat-label">HANDS</p>
        </div>
        <div className="stat-item">
          <p className="stat-value" style={{ color: confidenceColor }}>{confidence}%</p>
          <p className="stat-label">CONFIDENCE</p>
        </div>
        <div className="stat-item">
          <p className="stat-value">{stats.fps || 0}</p>
          <p className="stat-label">FPS</p>
        </div>
      </div>

      {/* Gesture display */}
      {stats.gesture && stats.gesture !== 'None' && (
        <div style={{
          marginTop: '12px',
          padding: '10px 14px',
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.15) 0%, rgba(124, 58, 237, 0.05) 100%)',
          borderRadius: '10px',
          border: '1px solid rgba(124, 58, 237, 0.2)',
          textAlign: 'center'
        }}>
          <p style={{ 
            margin: 0, 
            fontSize: '9px', 
            color: 'rgba(255, 255, 255, 0.5)',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            fontWeight: 600
          }}>Current Gesture</p>
          <p style={{ 
            margin: '6px 0 0 0', 
            fontSize: '14px', 
            fontWeight: 700,
            color: '#a78bfa',
            textTransform: 'capitalize'
          }}>{stats.gesture?.replace(/_/g, ' ') || 'None'}</p>
        </div>
      )}
    </div>
  );
}
