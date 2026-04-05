import React, { useEffect, useRef, useState, useCallback } from 'react';
import { browser } from 'wxt/browser';

export default function HandDetectionEngine() {
  const cursorRef = useRef(null);
  const isActiveRef = useRef(false);
  const lastGestureRef = useRef('None');
  const lastClickTimeRef = useRef(0);
  const smoothPosRef = useRef({ x: 0, y: 0 });
  const fpsCounterRef = useRef({ frames: 0, lastTime: Date.now(), fps: 0 });
  const isPinchingRef = useRef(false);
  const scrollAccumulatorRef = useRef(0);
  const lastScrollTimeRef = useRef(0);

  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState("Idle");
  const [stats, setStats] = useState({ gesture: "None", confidence: 0, hands: 0, fps: 0 });
  const [engineReady, setEngineReady] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [isClicking, setIsClicking] = useState(false);

  // Keep ref in sync with state for use in callbacks
  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  // Calculate FPS
  const updateFPS = useCallback(() => {
    fpsCounterRef.current.frames++;
    const now = Date.now();
    if (now - fpsCounterRef.current.lastTime >= 1000) {
      fpsCounterRef.current.fps = fpsCounterRef.current.frames;
      fpsCounterRef.current.frames = 0;
      fpsCounterRef.current.lastTime = now;
    }
    return fpsCounterRef.current.fps;
  }, []);

  // Smooth cursor movement with improved interpolation
  const smoothMove = useCallback((targetX, targetY) => {
    const smoothing = 0.25; // Lower = smoother
    smoothPosRef.current.x += (targetX - smoothPosRef.current.x) * smoothing;
    smoothPosRef.current.y += (targetY - smoothPosRef.current.y) * smoothing;
    return { x: smoothPosRef.current.x, y: smoothPosRef.current.y };
  }, []);

  // Detect pinch gesture (index finger tip close to thumb tip)
  const detectPinch = useCallback((landmarks) => {
    if (!landmarks || landmarks.length === 0) return false;
    const hand = landmarks[0];
    const thumbTip = hand[4];  // Thumb tip
    const indexTip = hand[8];  // Index finger tip
    
    if (!thumbTip || !indexTip) return false;
    
    // Calculate distance between thumb and index finger
    const dx = thumbTip.x - indexTip.x;
    const dy = thumbTip.y - indexTip.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Pinch threshold (adjust as needed)
    return distance < 0.05;
  }, []);

  // Smooth scroll function
  const smoothScroll = useCallback((direction) => {
    const now = Date.now();
    if (now - lastScrollTimeRef.current < 16) return; // ~60fps throttle
    lastScrollTimeRef.current = now;
    
    const scrollAmount = direction === 'down' ? 8 : -8;
    window.scrollBy({ top: scrollAmount, behavior: 'auto' });
  }, []);

  // Listen for events from the main world MediaPipe engine
  useEffect(() => {
    const handleEngineEvent = (event) => {
      const { type, ...data } = event.detail;
      
      switch (type) {
        case 'engine-loaded':
          console.log('[Abhasa UI] Engine loaded in main world');
          setEngineReady(true);
          break;
          
        case 'engine-ready':
          console.log('[Abhasa UI] Engine ready');
          break;
          
        case 'engine-status':
          setStatus(data.status);
          break;
          
        case 'engine-error':
          console.error('[Abhasa UI] Engine error:', data.message);
          setStatus(`Error: ${data.message}`);
          break;
          
        case 'camera-started':
          console.log('[Abhasa UI] Camera started');
          break;
          
        case 'gesture-detected':
          const fps = updateFPS();
          const newStats = { 
            gesture: data.gesture, 
            confidence: data.confidence,
            hands: data.landmarks?.length || 0,
            fps: fps
          };
          setStats(newStats);
          
          // Save to storage for sidepanel (throttled)
          browser.storage.local.set({ stats: newStats }).catch(() => {});
          
          // Update cursor position from index finger tip (landmark 8)
          if (data.landmarks && data.landmarks.length > 0) {
            const indexTip = data.landmarks[0][8]; // Index finger tip
            if (indexTip) {
              // Mirror the X coordinate (camera is mirrored)
              const rawX = (1 - indexTip.x) * window.innerWidth;
              const rawY = indexTip.y * window.innerHeight;
              const smoothed = smoothMove(rawX, rawY);
              setCursorPos(smoothed);
              
              // Dispatch cursor position for VoiceCommandEngine to use
              window.dispatchEvent(new CustomEvent('abhasa-cursor-update', {
                detail: smoothed
              }));
            }
          }
          
          // Check for pinch gesture (index finger click)
          const isPinching = detectPinch(data.landmarks);
          if (isPinching && !isPinchingRef.current && Date.now() - lastClickTimeRef.current > 400) {
            isPinchingRef.current = true;
            lastClickTimeRef.current = Date.now();
            performClick();
          } else if (!isPinching) {
            isPinchingRef.current = false;
          }
          
          // Execute gesture actions
          if (data.confidence >= 70) {
            executeGestureAction(data.gesture, data.landmarks);
          }
          break;
      }
    };

    window.addEventListener('abhasa-engine-event', handleEngineEvent);
    return () => window.removeEventListener('abhasa-engine-event', handleEngineEvent);
  }, [updateFPS, smoothMove, detectPinch]);

  // Send command to main world engine
  const sendCommand = useCallback((command, data = {}) => {
    window.dispatchEvent(new CustomEvent('abhasa-command', {
      detail: { command, ...data }
    }));
  }, []);

  // Listen for activation state from storage
  useEffect(() => {
    browser.storage.local.get('isActive').then((res) => {
      setIsActive(!!res.isActive);
    });

    const storageListener = (changes) => {
      if (changes.isActive) {
        setIsActive(changes.isActive.newValue);
      }
    };

    const messageListener = (message) => {
      if (message.type === 'TOGGLE_ACTIVE') {
        setIsActive(message.isActive);
      }
    };

    browser.storage.onChanged.addListener(storageListener);
    browser.runtime.onMessage.addListener(messageListener);

    return () => {
      browser.storage.onChanged.removeListener(storageListener);
      browser.runtime.onMessage.removeListener(messageListener);
    };
  }, []);

  // Start/Stop engine based on isActive
  useEffect(() => {
    if (isActive) {
      console.log('[Abhasa UI] Starting engine...');
      sendCommand('start');
    } else {
      console.log('[Abhasa UI] Stopping engine...');
      sendCommand('stop');
      setStatus('Stopped');
      setStats({ gesture: 'None', confidence: 0, hands: 0, fps: 0 });
    }
  }, [isActive, sendCommand]);

  const executeGestureAction = (gesture, landmarks) => {
    const now = Date.now();
    
    switch (gesture) {
      case 'Closed_Fist':
        // Scroll down smoothly - continuous small scrolls
        smoothScroll('down');
        break;
        
      case 'Open_Palm':
        // Scroll up smoothly - continuous small scrolls
        smoothScroll('up');
        break;
        
      case 'Pointing_Up':
        // Scroll to top
        if (lastGestureRef.current !== 'Pointing_Up') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
        
      case 'Victory':
        // Double click
        if (now - lastClickTimeRef.current > 500) {
          lastClickTimeRef.current = now;
          performClick(true);
        }
        break;
        
      case 'ILoveYou':
        // Right click
        if (now - lastClickTimeRef.current > 500) {
          lastClickTimeRef.current = now;
          performRightClick();
        }
        break;
        
      case 'Thumb_Up':
        // Thumbs up - can be used for like/confirm actions
        break;
        
      default:
        break;
    }
    
    lastGestureRef.current = gesture;
  };

  const performClick = (isDouble = false) => {
    setIsClicking(true);
    setTimeout(() => setIsClicking(false), 200);
    
    const x = smoothPosRef.current.x;
    const y = smoothPosRef.current.y;
    
    // Find element at cursor position
    const element = document.elementFromPoint(x, y);
    if (!element) return;
    
    // Find the closest clickable element (traverse up the DOM)
    let clickTarget = element;
    let parent = element;
    for (let i = 0; i < 5; i++) {
      if (!parent) break;
      if (parent.tagName === 'A' || parent.tagName === 'BUTTON' || 
          parent.onclick || parent.getAttribute('role') === 'button' ||
          parent.classList.contains('btn') || parent.classList.contains('button')) {
        clickTarget = parent;
        break;
      }
      parent = parent.parentElement;
    }
    
    // Dispatch mouse events in proper sequence
    const eventOptions = {
      view: window,
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      screenX: x,
      screenY: y,
      button: 0,
      buttons: 1
    };
    
    // Mouse down -> mouse up -> click sequence
    clickTarget.dispatchEvent(new MouseEvent('mousedown', eventOptions));
    clickTarget.dispatchEvent(new MouseEvent('mouseup', eventOptions));
    clickTarget.dispatchEvent(new MouseEvent('click', eventOptions));
    
    if (isDouble) {
      clickTarget.dispatchEvent(new MouseEvent('dblclick', eventOptions));
    }
    
    // For links, trigger native click
    if (clickTarget.tagName === 'A' && clickTarget.href) {
      clickTarget.click();
    }
    
    // Focus input elements
    if (clickTarget.tagName === 'INPUT' || clickTarget.tagName === 'TEXTAREA') {
      clickTarget.focus();
    }
    
    console.log('[Abhasa] Clicked:', clickTarget.tagName, clickTarget.href || clickTarget.textContent?.substring(0, 20));
  };

  const performRightClick = () => {
    setIsClicking(true);
    setTimeout(() => setIsClicking(false), 150);
    
    const x = cursorPos.x;
    const y = cursorPos.y;
    
    const element = document.elementFromPoint(x, y);
    if (element) {
      const contextMenuEvent = new MouseEvent('contextmenu', {
        view: window,
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y
      });
      element.dispatchEvent(contextMenuEvent);
    }
  };

  // Don't render if not active
  if (!isActive) return null;

  const statusColor =
    status.includes('Error') ? '#ef4444' :
    status === 'Active & Detecting' ? '#22c55e' : '#f59e0b';

  const confidenceColor = 
    stats.confidence >= 80 ? '#22c55e' :
    stats.confidence >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <>
      {/* Custom Cursor */}
      <div
        ref={cursorRef}
        style={{
          position: 'fixed',
          left: cursorPos.x - 12,
          top: cursorPos.y - 12,
          width: '24px',
          height: '24px',
          pointerEvents: 'none',
          zIndex: 2147483646,
          transition: 'transform 0.1s ease-out',
          transform: isClicking ? 'scale(0.8)' : 'scale(1)'
        }}
      >
        {/* Outer ring */}
        <div style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: '2px solid #7c3aed',
          opacity: 0.8
        }} />
        {/* Inner dot */}
        <div style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: isClicking ? '#22c55e' : '#7c3aed',
          boxShadow: `0 0 10px ${isClicking ? '#22c55e' : '#7c3aed'}`
        }} />
        {/* Click ripple */}
        {isClicking && (
          <div style={{
            position: 'absolute',
            inset: '-8px',
            borderRadius: '50%',
            border: '2px solid #22c55e',
            animation: 'abhasa-ripple 0.3s ease-out'
          }} />
        )}
      </div>

      {/* Compact Stats Box */}
      <div style={{
        position: 'fixed',
        bottom: '16px',
        left: '16px',
        zIndex: 2147483647,
        background: 'linear-gradient(135deg, rgba(15, 15, 20, 0.95) 0%, rgba(30, 20, 50, 0.95) 100%)',
        backdropFilter: 'blur(10px)',
        color: '#fff',
        padding: '12px 16px',
        borderRadius: '16px',
        border: '1px solid rgba(124, 58, 237, 0.3)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.05) inset',
        pointerEvents: 'auto',
        minWidth: '180px'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: statusColor,
              boxShadow: `0 0 8px ${statusColor}`,
              animation: status === 'Active & Detecting' ? 'abhasa-pulse 2s infinite' : 'none'
            }} />
            <span style={{ 
              fontWeight: 700, 
              fontSize: '11px',
              background: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '0.5px'
            }}>
              ABHASA
            </span>
          </div>
          <span style={{ 
            fontSize: '9px', 
            color: '#666',
            padding: '2px 6px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '4px'
          }}>
            {stats.fps} FPS
          </span>
        </div>

        {/* Gesture & Confidence */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          background: 'rgba(255,255,255,0.03)',
          borderRadius: '10px',
          marginBottom: '8px'
        }}>
          <div>
            <div style={{ fontSize: '9px', color: '#888', marginBottom: '2px' }}>GESTURE</div>
            <div style={{ 
              fontSize: '13px', 
              fontWeight: 600,
              color: stats.gesture !== 'None' ? '#fff' : '#666'
            }}>
              {stats.gesture.replace(/_/g, ' ')}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '9px', color: '#888', marginBottom: '2px' }}>CONF</div>
            <div style={{ 
              fontSize: '13px', 
              fontWeight: 700,
              color: confidenceColor
            }}>
              {stats.confidence}%
            </div>
          </div>
        </div>

        {/* Confidence Bar */}
        <div style={{
          height: '3px',
          backgroundColor: 'rgba(255,255,255,0.1)',
          borderRadius: '2px',
          overflow: 'hidden'
        }}>
          <div style={{
            height: '100%',
            width: `${stats.confidence}%`,
            background: `linear-gradient(90deg, ${confidenceColor} 0%, ${confidenceColor}88 100%)`,
            borderRadius: '2px',
            transition: 'width 0.2s ease'
          }} />
        </div>
      </div>

      {/* CSS Keyframes */}
      <style>{`
        @keyframes abhasa-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes abhasa-ripple {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>
    </>
  );
}
