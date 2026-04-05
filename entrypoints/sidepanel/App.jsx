import { useState, useEffect } from 'react';
import { browser } from 'wxt/browser';
import { Header, StatusCard, Button, Tabs, Alert, Footer, Loading, VoiceCommandGuide } from '../../src/Components';
import './styles.css';

export default function App() {
  const [isActive, setIsActive] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceStats, setVoiceStats] = useState({
    isListening: false,
    lastCommand: '',
    status: 'Idle'
  });
  const [stats, setStats] = useState({
    hands: 0,
    confidence: 0,
    fps: 0,
    clicks: 0
  });
  const [settings, setSettings] = useState({
    sensitivity: 50,
    soundEnabled: true,
    detectionDelay: 100,
    smoothing: 70,
    feedbackVibration: true
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const loadState = async () => {
      try {
        const data = await browser.storage.local.get(['isActive', 'voiceActive', 'stats', 'voiceStats', 'settings']);
        if (data.isActive !== undefined) {
          setIsActive(data.isActive);
        }
        if (data.voiceActive !== undefined) {
          setVoiceActive(data.voiceActive);
        }
        if (data.stats) {
          setStats(data.stats);
        }
        if (data.voiceStats) {
          setVoiceStats(data.voiceStats);
        }
        if (data.settings) {
          setSettings({ ...settings, ...data.settings });
        }
      } catch (error) {
        console.error('Error loading state:', error);
      }
      setLoading(false);
    };

    loadState();

    const interval = setInterval(async () => {
      try {
        const data = await browser.storage.local.get(['stats', 'voiceStats']);
        if (data.stats) {
          setStats(data.stats);
        }
        if (data.voiceStats) {
          setVoiceStats(data.voiceStats);
        }
      } catch (error) {
        //console.error('Error updating stats:', error);
      }
    }, 500); // Update more frequently for real-time feedback

    return () => clearInterval(interval);
  }, []);

  const handleToggleActive = async () => {
    const newState = !isActive;
    setIsActive(newState);

    try {
      await browser.storage.local.set({ isActive: newState });

      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        await browser.tabs.sendMessage(tabs[0].id, {
          type: 'TOGGLE_ACTIVE',
          isActive: newState
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Error toggling active state:', error);
    }
  };

  const handleToggleVoice = async () => {
    const newState = !voiceActive;
    setVoiceActive(newState);

    try {
      await browser.storage.local.set({ voiceActive: newState });

      const tabs = await browser.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        await browser.tabs.sendMessage(tabs[0].id, {
          type: 'TOGGLE_VOICE',
          isActive: newState
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Error toggling voice state:', error);
    }
  };

  const handleSettingChange = async (key, value) => {
    const updatedSettings = { ...settings, [key]: value };
    setSettings(updatedSettings);

    try {
      await browser.storage.local.set({ settings: updatedSettings });
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const handleResetSettings = async () => {
    const defaultSettings = {
      sensitivity: 50,
      soundEnabled: true,
      detectionDelay: 100,
      smoothing: 70,
      feedbackVibration: true
    };
    setSettings(defaultSettings);

    try {
      await browser.storage.local.set({ settings: defaultSettings });
    } catch (error) {
      console.error('Error resetting settings:', error);
    }
  };

  const handleReset = async () => {
    try {
      await browser.storage.local.set({
        stats: { hands: 0, confidence: 0, fps: 0, clicks: 0 }
      });
      setStats({ hands: 0, confidence: 0, fps: 0, clicks: 0 });
    } catch (error) {
      console.error('Error resetting stats:', error);
    }
  };

  if (loading) {
    return <Loading message="Loading Abhasa..." />;
  }

  const tabs = [
    {
      id: 'dashboard',
      label: '🎯 Dashboard',
      content: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <StatusCard isActive={isActive} stats={stats} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Button 
              onClick={handleToggleActive}
              variant={isActive ? 'pause' : 'start'}
            >
              {isActive ? '⏸️ Pause Hand Detection' : '✋ Start Hand Detection'}
            </Button>

            <Button 
              onClick={handleToggleVoice}
              variant={voiceActive ? 'pause' : 'start'}
              style={{
                background: voiceActive 
                  ? 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)'
                  : 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
              }}
            >
              {voiceActive ? '🔇 Stop Voice Commands' : '🎤 Start Voice Commands'}
            </Button>

            <Button 
              onClick={handleReset}
              variant="reset"
            >
              🔄 Reset Stats
            </Button>
          </div>

          {/* Voice Command Status */}
          {voiceActive && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
              borderRadius: '12px',
              padding: '14px',
              border: '1px solid rgba(16, 185, 129, 0.2)',
            }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                marginBottom: '10px'
              }}>
                <span style={{ 
                  fontWeight: '700', 
                  color: '#34d399', 
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>🎤 Voice Status</span>
                <span style={{
                  background: voiceStats.isListening 
                    ? 'rgba(34, 197, 94, 0.2)' 
                    : 'rgba(245, 158, 11, 0.2)',
                  color: voiceStats.isListening ? '#34d399' : '#fbbf24',
                  padding: '3px 10px',
                  borderRadius: '10px',
                  fontSize: '10px',
                  fontWeight: '600',
                  border: voiceStats.isListening 
                    ? '1px solid rgba(34, 197, 94, 0.3)' 
                    : '1px solid rgba(245, 158, 11, 0.3)'
                }}>
                  {voiceStats.status}
                </span>
              </div>
              {voiceStats.lastCommand && (
                <div style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: 'rgba(255, 255, 255, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}>
                  <strong style={{ color: '#34d399' }}>Last Command:</strong> "{voiceStats.lastCommand}"
                </div>
              )}
            </div>
          )}

          {/* Gesture Guide */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(236, 72, 153, 0.05) 100%)',
            borderRadius: '12px',
            padding: '14px',
            flexShrink: 0,
            border: '1px solid rgba(124, 58, 237, 0.2)',
          }}>
            <p style={{
              fontWeight: '700',
              color: '#a78bfa',
              fontSize: '11px',
              margin: '0 0 12px 0',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>👆 Gestures Guide</p>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '8px'
            }}>
              <div className="gesture-card">
                <span className="gesture-emoji">👆</span>
                <p className="gesture-name">Index</p>
                <p className="gesture-action">Cursor</p>
              </div>
              <div className="gesture-card">
                <span className="gesture-emoji">🤏</span>
                <p className="gesture-name">Pinch</p>
                <p className="gesture-action">Click</p>
              </div>
              <div className="gesture-card">
                <span className="gesture-emoji">✊</span>
                <p className="gesture-name">Fist</p>
                <p className="gesture-action">Scroll</p>
              </div>
            </div>
          </div>

          {/* Voice Commands Quick Guide */}
          <VoiceCommandGuide compact={true} />

          {/* Click Statistics */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '12px',
            padding: '14px',
            fontSize: '11px',
            lineHeight: '1.6',
            color: 'rgba(255, 255, 255, 0.7)'
          }}>
            <p style={{
              fontWeight: '700',
              color: '#60a5fa',
              fontSize: '11px',
              margin: '0 0 10px 0',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>📊 Statistics</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                textAlign: 'center'
              }}>
                <p style={{ margin: '0', fontWeight: '600', color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', textTransform: 'uppercase' }}>Total Clicks</p>
                <p style={{ margin: '6px 0 0 0', fontSize: '24px', fontWeight: '800', color: '#60a5fa' }}>{stats.clicks || 0}</p>
              </div>
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                textAlign: 'center'
              }}>
                <p style={{ margin: '0', fontWeight: '600', color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', textTransform: 'uppercase' }}>Detection</p>
                <p style={{ margin: '6px 0 0 0', fontSize: '24px', fontWeight: '800', color: '#60a5fa' }}>
                  {isActive ? (stats.confidence || 0) + '%' : '--'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'settings',
      label: '⚙️ Settings',
      content: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ marginBottom: '4px', fontWeight: '700', color: 'rgba(255, 255, 255, 0.5)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px' }}>Detection Settings</h3>
          
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            padding: '14px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <label style={{ fontWeight: '600', color: '#fff', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
              Sensitivity
              <span style={{ color: '#a78bfa' }}>{settings.sensitivity}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.sensitivity}
              onChange={(e) => handleSettingChange('sensitivity', parseInt(e.target.value))}
              className="slider-input"
            />
            <p style={{ margin: '0', fontSize: '10px', color: 'rgba(255, 255, 255, 0.4)' }}>Higher = More responsive to hand movements</p>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            padding: '14px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <label style={{ fontWeight: '600', color: '#fff', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
              Smoothing
              <span style={{ color: '#a78bfa' }}>{settings.smoothing}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.smoothing}
              onChange={(e) => handleSettingChange('smoothing', parseInt(e.target.value))}
              className="slider-input"
            />
            <p style={{ margin: '0', fontSize: '10px', color: 'rgba(255, 255, 255, 0.4)' }}>Higher = Smoother cursor movement</p>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            padding: '14px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <label style={{ fontWeight: '600', color: '#fff', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
              Detection Delay
              <span style={{ color: '#a78bfa' }}>{settings.detectionDelay}ms</span>
            </label>
            <input
              type="range"
              min={50}
              max={500}
              step={50}
              value={settings.detectionDelay}
              onChange={(e) => handleSettingChange('detectionDelay', parseInt(e.target.value))}
              className="slider-input"
            />
            <p style={{ margin: '0', fontSize: '10px', color: 'rgba(255, 255, 255, 0.4)' }}>Lower = Faster detection (higher CPU)</p>
          </div>

          <h3 style={{ marginTop: '12px', marginBottom: '4px', fontWeight: '700', color: 'rgba(255, 255, 255, 0.5)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px' }}>Feedback</h3>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <label style={{ fontWeight: '600', color: '#fff', fontSize: '12px' }}>Sound Feedback</label>
            <div style={{ position: 'relative', width: '48px', height: '26px' }}>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => handleSettingChange('soundEnabled', e.target.checked)}
                style={{ display: 'none' }}
              />
              <label 
                onClick={() => handleSettingChange('soundEnabled', !settings.soundEnabled)}
                style={{
                  position: 'absolute',
                  cursor: 'pointer',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: settings.soundEnabled ? '#7c3aed' : 'rgba(75, 85, 99, 0.5)',
                  borderRadius: '26px',
                  boxShadow: settings.soundEnabled ? '0 0 20px rgba(124, 58, 237, 0.4)' : 'none',
                  transition: 'all 0.3s ease',
                  display: 'block'
                }}>
                <span style={{
                  position: 'absolute',
                  height: '20px',
                  width: '20px',
                  left: settings.soundEnabled ? '25px' : '3px',
                  bottom: '3px',
                  backgroundColor: 'white',
                  borderRadius: '50%',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'block'
                }}></span>
              </label>
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px',
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <label style={{ fontWeight: '600', color: '#fff', fontSize: '12px' }}>Vibration Feedback</label>
            <div style={{ position: 'relative', width: '48px', height: '26px' }}>
              <input
                type="checkbox"
                checked={settings.feedbackVibration}
                onChange={(e) => handleSettingChange('feedbackVibration', e.target.checked)}
                style={{ display: 'none' }}
              />
              <label 
                onClick={() => handleSettingChange('feedbackVibration', !settings.feedbackVibration)}
                style={{
                  position: 'absolute',
                  cursor: 'pointer',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: settings.feedbackVibration ? '#7c3aed' : 'rgba(75, 85, 99, 0.5)',
                  borderRadius: '26px',
                  boxShadow: settings.feedbackVibration ? '0 0 20px rgba(124, 58, 237, 0.4)' : 'none',
                  transition: 'all 0.3s ease',
                  display: 'block'
                }}>
                <span style={{
                  position: 'absolute',
                  height: '20px',
                  width: '20px',
                  left: settings.feedbackVibration ? '25px' : '3px',
                  bottom: '3px',
                  backgroundColor: 'white',
                  borderRadius: '50%',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'block'
                }}></span>
              </label>
            </div>
          </div>

          <Button
            onClick={handleResetSettings}
            variant="reset"
            style={{ marginTop: '12px' }}
          >
            ↺ Reset to Default
          </Button>
        </div>
      )
    },
    {
      id: 'voice',
      label: '🎤 Voice',
      content: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ marginBottom: '4px', fontWeight: '700', color: 'rgba(255, 255, 255, 0.5)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px' }}>Voice Commands</h3>
          
          <div style={{
            background: voiceActive 
              ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)'
              : 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.05) 100%)',
            borderRadius: '12px',
            padding: '14px',
            border: voiceActive 
              ? '1px solid rgba(16, 185, 129, 0.2)'
              : '1px solid rgba(239, 68, 68, 0.2)',
            marginBottom: '8px'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              marginBottom: '12px'
            }}>
              <span style={{ 
                fontWeight: '700', 
                color: voiceActive ? '#34d399' : '#f87171', 
                fontSize: '12px'
              }}>
                {voiceActive ? '● Voice Commands Active' : '○ Voice Commands Inactive'}
              </span>
            </div>
            <Button 
              onClick={handleToggleVoice}
              variant={voiceActive ? 'pause' : 'start'}
              style={{
                width: '100%',
                background: voiceActive 
                  ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.9) 0%, rgba(220, 38, 38, 0.9) 100%)'
                  : 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
              }}
            >
              {voiceActive ? '🔇 Stop Listening' : '🎤 Start Listening'}
            </Button>
          </div>

          {voiceStats.lastCommand && (
            <div style={{
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
              borderRadius: '12px',
              padding: '12px',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              marginBottom: '8px'
            }}>
              <p style={{ 
                margin: '0 0 4px 0', 
                fontSize: '10px', 
                color: '#60a5fa',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>Last Command</p>
              <p style={{ 
                margin: '0', 
                fontSize: '14px', 
                color: '#fff',
                fontWeight: '700'
              }}>"{voiceStats.lastCommand}"</p>
            </div>
          )}

          <h4 style={{ 
            marginTop: '8px',
            marginBottom: '4px', 
            fontWeight: '700', 
            color: 'rgba(255, 255, 255, 0.5)', 
            fontSize: '11px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>Available Commands</h4>
          
          <VoiceCommandGuide compact={false} />
        </div>
      )
    },
    {
      id: 'about',
      label: '📖 About',
      content: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '11px', lineHeight: '1.6', color: 'rgba(255, 255, 255, 0.6)' }}>
          <Alert type="info" message="Abhasa v1.0.0 - Virtual Click Control" />
          
          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            padding: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: '700', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '10px' }}>What is Abhasa?</p>
            <p style={{ margin: '0', fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Abhasa is a Chrome extension that lets you control your computer using hand gestures and voice commands captured by your webcam and microphone.</p>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            padding: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: '700', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '10px' }}>How to Use?</p>
            <ul style={{ margin: '0', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Allow camera and microphone access when prompted</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Click "Start Detection" to activate</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Use index finger to move cursor</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Use pinch gesture to click</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Use voice commands for advanced actions</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Adjust settings for optimal performance</li>
            </ul>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            borderRadius: '12px',
            padding: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)'
          }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: '700', color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '10px' }}>Hand Gestures</p>
            <ul style={{ margin: '0', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>👆 <strong style={{ color: '#34d399' }}>Index Finger</strong> - Controls cursor position</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>🤏 <strong style={{ color: '#34d399' }}>Pinch</strong> - Performs click action</li>
              <li style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>✊ <strong style={{ color: '#34d399' }}>Fist</strong> - Scroll down</li>
            </ul>
          </div>

          <div style={{ 
            paddingTop: '12px', 
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            textAlign: 'center'
          }}>
            <p style={{ margin: '0 0 4px 0', fontWeight: '700', color: 'rgba(255, 255, 255, 0.5)', fontSize: '10px', textTransform: 'uppercase' }}>Powered by</p>
            <p style={{ margin: '0', fontSize: '10px', color: 'rgba(255, 255, 255, 0.3)' }}>MediaPipe + Web Speech API</p>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="sidepanel-wrapper">
      <Header title="Abhasa" subtitle="Virtual Click Control" icon="🎯" />

      <div className="content">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>

      <Footer />
    </div>
  );
}