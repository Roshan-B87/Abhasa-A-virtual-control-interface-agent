import React, { useEffect, useRef, useState, useCallback } from 'react';
import { browser } from 'wxt/browser';

// Simple voice command mapping
const VOICE_COMMANDS = {
  'scroll down': 'scrollDown', 'go down': 'scrollDown', 'down': 'scrollDown',
  'scroll up': 'scrollUp', 'go up': 'scrollUp', 'up': 'scrollUp',
  'page down': 'pageDown', 'page up': 'pageUp',
  'top': 'scrollTop', 'go to top': 'scrollTop', 'bottom': 'scrollBottom', 'go to bottom': 'scrollBottom',
  'back': 'goBack', 'go back': 'goBack', 'forward': 'goForward', 'go forward': 'goForward',
  'refresh': 'refresh', 'reload': 'refresh',
  'click': 'click', 'tap': 'click', 'double click': 'doubleClick', 'right click': 'rightClick',
  'new tab': 'newTab', 'close tab': 'closeTab', 'close': 'closeTab',
  'next tab': 'nextTab', 'next': 'nextTab', 'previous tab': 'prevTab', 'previous': 'prevTab',
  'zoom in': 'zoomIn', 'zoom out': 'zoomOut', 'reset zoom': 'resetZoom',
  'stop': 'stopListening', 'stop listening': 'stopListening', 'pause': 'stopListening',
};

// Search trigger phrases
const SEARCH_TRIGGERS = ['search for', 'search', 'google', 'look up', 'find'];

export default function VoiceCommandEngine() {
  const recognitionRef = useRef(null);
  const cursorPosRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const shouldRestartRef = useRef(true);
  const isRestartingRef = useRef(false);  // Prevent multiple simultaneous restarts
  
  const [isActive, setIsActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState('');
  const [status, setStatus] = useState('Idle');
  const [transcript, setTranscript] = useState('');

  // Listen for cursor position updates from HandDetectionEngine
  useEffect(() => {
    const handleCursorUpdate = (event) => {
      cursorPosRef.current = event.detail;
    };
    window.addEventListener('abhasa-cursor-update', handleCursorUpdate);
    return () => window.removeEventListener('abhasa-cursor-update', handleCursorUpdate);
  }, []);

  // Execute action
  const executeAction = useCallback((action) => {
    console.log('[Abhasa Voice] Executing:', action);
    
    switch (action) {
      case 'scrollDown': window.scrollBy({ top: 300, behavior: 'smooth' }); break;
      case 'scrollUp': window.scrollBy({ top: -300, behavior: 'smooth' }); break;
      case 'pageDown': window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' }); break;
      case 'pageUp': window.scrollBy({ top: -window.innerHeight * 0.8, behavior: 'smooth' }); break;
      case 'scrollTop': window.scrollTo({ top: 0, behavior: 'smooth' }); break;
      case 'scrollBottom': window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); break;
      case 'goBack': window.history.back(); break;
      case 'goForward': window.history.forward(); break;
      case 'refresh': window.location.reload(); break;
      case 'click':
        const el = document.elementFromPoint(cursorPosRef.current.x, cursorPosRef.current.y);
        if (el) el.click();
        break;
      case 'doubleClick':
        const el2 = document.elementFromPoint(cursorPosRef.current.x, cursorPosRef.current.y);
        if (el2) { el2.click(); el2.click(); }
        break;
      case 'rightClick':
        const el3 = document.elementFromPoint(cursorPosRef.current.x, cursorPosRef.current.y);
        if (el3) el3.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: cursorPosRef.current.x, clientY: cursorPosRef.current.y }));
        break;
      case 'newTab': browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'newTab' }); break;
      case 'closeTab': browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'closeTab' }); break;
      case 'nextTab': browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'nextTab' }); break;
      case 'prevTab': browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'prevTab' }); break;
      case 'zoomIn': document.body.style.zoom = (parseFloat(document.body.style.zoom || 1) + 0.1).toString(); break;
      case 'zoomOut': document.body.style.zoom = (parseFloat(document.body.style.zoom || 1) - 0.1).toString(); break;
      case 'resetZoom': document.body.style.zoom = '1'; break;
      case 'stopListening':
        shouldRestartRef.current = false;
        if (recognitionRef.current) recognitionRef.current.stop();
        setIsListening(false);
        setStatus('Stopped');
        browser.storage.local.set({ voiceActive: false });
        break;
    }
  }, []);

  // Process voice transcript - find matching command
  const processTranscript = useCallback((text) => {
    const normalized = text.toLowerCase().trim();
    console.log('[Abhasa Voice] Processing:', normalized);
    
    // Check for search queries first (e.g., "search for cats", "google weather")
    for (const trigger of SEARCH_TRIGGERS) {
      if (normalized.startsWith(trigger + ' ') || normalized.startsWith(trigger)) {
        // Extract search query after the trigger word
        let searchQuery = normalized.replace(trigger, '').trim();
        if (searchQuery) {
          console.log('[Abhasa Voice] 🔍 Searching for:', searchQuery);
          setLastCommand(`search: ${searchQuery}`);
          // Open Google search in new tab
          const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
          window.open(searchUrl, '_blank');
          return true;
        }
      }
    }
    
    // Check for "open [website]" command
    if (normalized.startsWith('open ') || normalized.startsWith('go to ')) {
      let site = normalized.replace(/^(open|go to)\s+/, '').trim();
      if (site) {
        console.log('[Abhasa Voice] 🌐 Opening:', site);
        setLastCommand(`open: ${site}`);
        // Add .com if no domain extension
        if (!site.includes('.')) {
          site = site + '.com';
        }
        // Add https if no protocol
        if (!site.startsWith('http')) {
          site = 'https://' + site;
        }
        window.open(site, '_blank');
        return true;
      }
    }
    
    // Check for exact match first
    if (VOICE_COMMANDS[normalized]) {
      setLastCommand(normalized);
      executeAction(VOICE_COMMANDS[normalized]);
      return true;
    }
    
    // Check if text contains any command (longer commands first)
    const sortedCommands = Object.keys(VOICE_COMMANDS).sort((a, b) => b.length - a.length);
    for (const cmd of sortedCommands) {
      if (normalized.includes(cmd)) {
        setLastCommand(cmd);
        executeAction(VOICE_COMMANDS[cmd]);
        return true;
      }
    }
    
    console.log('[Abhasa Voice] No command matched:', normalized);
    return false;
  }, [executeAction]);

  // Start speech recognition - SIMPLE VERSION like the example
  const startRecognition = useCallback(() => {
    // Prevent multiple simultaneous starts
    if (isRestartingRef.current) {
      console.log('[Abhasa Voice] Already restarting, skipping...');
      return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.log('[Abhasa Voice] Speech Recognition not supported');
      setStatus('Not Supported');
      return;
    }

    // Stop any existing recognition first
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;  // Prevent restart loop
        recognitionRef.current.stop();
      } catch (e) {}
    }

    // Create fresh instance each time
    const recognition = new SpeechRecognition();
    recognition.continuous = false;  // Changed: single utterance mode is more stable
    recognition.interimResults = false;  // Only final results - more reliable!
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;
    
    recognition.onstart = () => {
      console.log('[Abhasa Voice] ✓ Recognition STARTED - speak now!');
      isRestartingRef.current = false;
      setIsListening(true);
      setStatus('🎤 Listening...');
    };
    
    recognition.onend = () => {
      console.log('[Abhasa Voice] Recognition ended');
      setIsListening(false);
      
      // Auto-restart if should continue (with longer delay)
      if (shouldRestartRef.current && !isRestartingRef.current) {
        isRestartingRef.current = true;
        console.log('[Abhasa Voice] Will restart in 500ms...');
        setTimeout(() => {
          if (shouldRestartRef.current) {
            startRecognition();  // Create new instance instead of reusing
          }
          isRestartingRef.current = false;
        }, 500);  // Longer delay to prevent rapid loop
      } else {
        setStatus('Stopped');
      }
    };
    
    recognition.onerror = (event) => {
      console.log('[Abhasa Voice] Error:', event.error);
      
      if (event.error === 'not-allowed') {
        setStatus('❌ Mic Denied');
        shouldRestartRef.current = false;
        isRestartingRef.current = false;
      } else if (event.error === 'no-speech') {
        // Normal - silence detected, will auto-restart via onend
        setStatus('🎤 Waiting for speech...');
      } else if (event.error === 'network') {
        setStatus('⚠️ Network Error');
      } else if (event.error === 'aborted') {
        // Normal when stopping - don't do anything special
        console.log('[Abhasa Voice] Aborted (normal)');
      }
    };
    
    recognition.onresult = (event) => {
      // Get the transcript from this result
      const current = event.resultIndex;
      const result = event.results[current];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      
      console.log('[Abhasa Voice] >>> RESULT:', transcript, '(confidence:', (confidence * 100).toFixed(1) + '%)');
      setTranscript(transcript);
      setStatus('Processing...');
      
      // Process the command
      if (transcript.trim()) {
        processTranscript(transcript);
      }
      
      // Back to listening
      setTimeout(() => setStatus('🎤 Listening...'), 500);
    };
    
    recognitionRef.current = recognition;
    
    // Start it
    try {
      recognition.start();
      console.log('[Abhasa Voice] Starting recognition...');
    } catch (e) {
      console.log('[Abhasa Voice] Start error:', e.message);
    }
  }, [processTranscript]);

  // Stop recognition
  const stopRecognition = useCallback(() => {
    shouldRestartRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
    }
    setIsListening(false);
    setStatus('Stopped');
  }, []);

  // Listen for activation from storage/messages
  useEffect(() => {
    browser.storage.local.get('voiceActive').then((res) => {
      setIsActive(!!res.voiceActive);
    });

    const storageListener = (changes) => {
      if (changes.voiceActive) {
        setIsActive(changes.voiceActive.newValue);
      }
    };

    const messageListener = (message) => {
      if (message.type === 'TOGGLE_VOICE') {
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

  // Start/Stop based on isActive
  useEffect(() => {
    if (isActive) {
      console.log('[Abhasa Voice] Activating...');
      shouldRestartRef.current = true;
      startRecognition();
    } else {
      console.log('[Abhasa Voice] Deactivating...');
      stopRecognition();
    }
  }, [isActive, startRecognition, stopRecognition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      shouldRestartRef.current = false;
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  // Save voice stats to storage
  useEffect(() => {
    if (isActive) {
      browser.storage.local.set({
        voiceStats: { isListening, lastCommand, status }
      }).catch(() => {});
    }
  }, [isActive, isListening, lastCommand, status]);

  // Don't render if not active
  if (!isActive) return null;

  return (
    <>
      {/* Voice Status Box */}
      <div style={{
        position: 'fixed',
        bottom: '16px',
        right: '16px',
        zIndex: 2147483647,
        background: 'linear-gradient(135deg, rgba(15, 15, 20, 0.95) 0%, rgba(20, 30, 50, 0.95) 100%)',
        backdropFilter: 'blur(10px)',
        color: '#fff',
        padding: '12px 16px',
        borderRadius: '16px',
        border: `1px solid ${isListening ? 'rgba(34, 197, 94, 0.5)' : 'rgba(255,255,255,0.1)'}`,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        minWidth: '200px',
        maxWidth: '280px'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '10px', height: '10px', borderRadius: '50%',
              backgroundColor: isListening ? '#22c55e' : '#666',
              boxShadow: isListening ? '0 0 10px #22c55e' : 'none',
              animation: isListening ? 'pulse 1.5s infinite' : 'none'
            }} />
            <span style={{ fontWeight: 700, fontSize: '12px', color: '#22c55e' }}>🎤 VOICE</span>
          </div>
          <span style={{ fontSize: '10px', color: '#888', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>
            {status}
          </span>
        </div>

        {/* Transcript */}
        {transcript && (
          <div style={{
            padding: '8px 10px', background: 'rgba(34, 197, 94, 0.15)', borderRadius: '8px',
            marginBottom: '8px', fontSize: '12px', color: '#86efac', fontStyle: 'italic'
          }}>
            "{transcript}"
          </div>
        )}

        {/* Last Command */}
        {lastCommand && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '8px 10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px'
          }}>
            <div>
              <div style={{ fontSize: '9px', color: '#666', marginBottom: '2px' }}>LAST COMMAND</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff', textTransform: 'capitalize' }}>{lastCommand}</div>
            </div>
            <span style={{ color: '#22c55e', fontSize: '16px' }}>✓</span>
          </div>
        )}
      </div>

      {/* Listening indicator at top */}
      {isListening && (
        <div style={{
          position: 'fixed', top: '16px', right: '16px', zIndex: 2147483647,
          background: 'rgba(34, 197, 94, 0.9)', color: '#fff',
          padding: '8px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
          display: 'flex', alignItems: 'center', gap: '8px',
          boxShadow: '0 4px 12px rgba(34, 197, 94, 0.4)',
          animation: 'pulse 2s infinite'
        }}>
          <span>🎙️</span> Listening...
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </>
  );
}

export { VOICE_COMMANDS };
