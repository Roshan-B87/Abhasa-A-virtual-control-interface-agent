const voiceCommands = [
  { category: '📜 Scrolling', commands: [
    { phrase: '"Scroll down"', action: 'Scroll page down' },
    { phrase: '"Scroll up"', action: 'Scroll page up' },
    { phrase: '"Page down"', action: 'Scroll one page down' },
    { phrase: '"Page up"', action: 'Scroll one page up' },
    { phrase: '"Go to top"', action: 'Scroll to top' },
    { phrase: '"Go to bottom"', action: 'Scroll to bottom' },
  ]},
  { category: '🔙 Navigation', commands: [
    { phrase: '"Go back"', action: 'Previous page' },
    { phrase: '"Go forward"', action: 'Next page' },
    { phrase: '"Refresh"', action: 'Reload page' },
  ]},
  { category: '🖱️ Clicking', commands: [
    { phrase: '"Click"', action: 'Click at cursor position' },
    { phrase: '"Double click"', action: 'Double click' },
    { phrase: '"Right click"', action: 'Open context menu' },
  ]},
  { category: '📑 Tabs', commands: [
    { phrase: '"New tab"', action: 'Open new tab' },
    { phrase: '"Close tab"', action: 'Close current tab' },
    { phrase: '"Next tab"', action: 'Switch to next tab' },
    { phrase: '"Previous tab"', action: 'Switch to previous tab' },
  ]},
  { category: '🔍 Search', commands: [
    { phrase: '"Search [query]"', action: 'Google search' },
    { phrase: '"Find [text]"', action: 'Find on page' },
  ]},
  { category: '🔊 Reading', commands: [
    { phrase: '"Read page"', action: 'Read content aloud' },
    { phrase: '"Stop reading"', action: 'Stop text-to-speech' },
  ]},
  { category: '🔎 Zoom', commands: [
    { phrase: '"Zoom in"', action: 'Increase zoom' },
    { phrase: '"Zoom out"', action: 'Decrease zoom' },
    { phrase: '"Reset zoom"', action: 'Reset to 100%' },
  ]},
];

export default function VoiceCommandGuide({ compact = false }) {
  if (compact) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
        borderRadius: '12px',
        padding: '14px',
        border: '1px solid rgba(16, 185, 129, 0.2)'
      }}>
        <h4 style={{ 
          margin: '0 0 10px 0', 
          fontSize: '11px', 
          color: '#34d399',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          🎤 Voice Commands
        </h4>
        <div style={{ 
          fontSize: '10px', 
          color: 'rgba(255, 255, 255, 0.7)',
          lineHeight: '1.6',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4px 12px'
        }}>
          <div><strong style={{ color: '#34d399' }}>📜</strong> "Scroll up/down"</div>
          <div><strong style={{ color: '#34d399' }}>🔙</strong> "Go back/forward"</div>
          <div><strong style={{ color: '#34d399' }}>🖱️</strong> "Click", "Double click"</div>
          <div><strong style={{ color: '#34d399' }}>📑</strong> "New/Close tab"</div>
          <div><strong style={{ color: '#34d399' }}>🔍</strong> "Search [query]"</div>
          <div><strong style={{ color: '#34d399' }}>🔊</strong> "Read page"</div>
          <div><strong style={{ color: '#34d399' }}>🔎</strong> "Zoom in/out"</div>
          <div><strong style={{ color: '#34d399' }}>⬆️</strong> "Go to top"</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '10px',
      paddingBottom: '8px'
    }}>
      {voiceCommands.map((category, idx) => (
        <div key={idx} style={{
          background: 'rgba(255, 255, 255, 0.03)',
          borderRadius: '12px',
          padding: '12px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          transition: 'all 0.3s ease'
        }}>
          <h4 style={{ 
            margin: '0 0 10px 0', 
            fontSize: '11px', 
            color: '#a78bfa',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {category.category}
          </h4>
          <div style={{ 
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            fontSize: '11px'
          }}>
            {category.commands.map((cmd, cmdIdx) => (
              <div key={cmdIdx} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span style={{ 
                  color: '#34d399', 
                  fontFamily: 'ui-monospace, monospace',
                  fontWeight: 500,
                  fontSize: '10px',
                  flexShrink: 0
                }}>
                  {cmd.phrase}
                </span>
                <span style={{ 
                  color: 'rgba(255, 255, 255, 0.5)', 
                  fontSize: '10px',
                  textAlign: 'right'
                }}>
                  {cmd.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
