import React, { useEffect, useRef, useState, useCallback } from 'react';
import { browser } from 'wxt/browser';

// Voice command mapping - simple and direct
const VOICE_COMMANDS = {
  // Navigation - scroll
  'scroll down': 'scrollDown',
  'scroll up': 'scrollUp',
  'go down': 'scrollDown',
  'go up': 'scrollUp',
  'down': 'scrollDown',
  'up': 'scrollUp',
  'page down': 'pageDown',
  'page up': 'pageUp',
  'go to top': 'scrollTop',
  'go to bottom': 'scrollBottom',
  'top': 'scrollTop',
  'bottom': 'scrollBottom',
  
  // Browser navigation
  'go back': 'goBack',
  'go forward': 'goForward',
  'back': 'goBack',
  'forward': 'goForward',
  'refresh': 'refresh',
  'reload': 'refresh',
  
  // Clicking
  'click': 'click',
  'tap': 'click',
  'double click': 'doubleClick',
  'right click': 'rightClick',
  
  // Tab management
  'new tab': 'newTab',
  'open tab': 'newTab',
  'close tab': 'closeTab',
  'close': 'closeTab',
  'next tab': 'nextTab',
  'next': 'nextTab',
  'previous tab': 'prevTab',
  'previous': 'prevTab',
  
  // Zoom
  'zoom in': 'zoomIn',
  'zoom out': 'zoomOut',
  'reset zoom': 'resetZoom',
  
  // Reading
  'read page': 'readPage',
  'stop reading': 'stopReading',
  'stop': 'stopListening',
  
  // Control
  'stop listening': 'stopListening',
  'pause': 'stopListening',
};

export default function VoiceCommandEngine() {
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const cursorPosRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const shouldRestartRef = useRef(false);
  
  const [isActive, setIsActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState('');
  const [status, setStatus] = useState('Idle');
  const [transcript, setTranscript] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // Keep ref in sync
  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Listen for cursor position updates from HandDetectionEngine
  useEffect(() => {
    const handleCursorUpdate = (event) => {
      cursorPosRef.current = event.detail;
    };
    window.addEventListener('abhasa-cursor-update', handleCursorUpdate);
    return () => window.removeEventListener('abhasa-cursor-update', handleCursorUpdate);
  }, []);

  // Initialize Speech Recognition
  const initializeRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error('[Abhasa Voice] Speech Recognition not supported');
      setStatus('Not Supported');
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true; // Changed back to true for continuous listening
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 5; // More alternatives for better matching

    recognition.onstart = () => {
      console.log('[Abhasa Voice] Recognition started - speak now!');
      setIsListening(true);
      setStatus('🎤 Listening...');
      lastProcessedTextRef.current = '';
      noSpeechCountRef.current = 0;
    };

    recognition.onend = () => {
      console.log('[Abhasa Voice] Recognition session ended');
      // Clear any pending restart
      clearTimeout(restartTimerRef.current);
      
      // Auto-restart if still active - use exponential backoff
      if (isListeningRef.current) {
        const backoffTime = Math.min(100 * Math.pow(1.5, noSpeechCountRef.current), 2000);
        restartTimerRef.current = setTimeout(() => {
          if (isListeningRef.current && recognitionRef.current) {
            try {
              console.log('[Abhasa Voice] Restarting recognition...');
              recognitionRef.current.start();
            } catch (e) {
              console.log('[Abhasa Voice] Restart error:', e.message);
              // If already started, that's fine. Otherwise retry
              if (!e.message.includes('already started')) {
                restartTimerRef.current = setTimeout(() => {
                  if (isListeningRef.current && recognitionRef.current) {
                    try {
                      recognitionRef.current.start();
                    } catch (err) {
                      console.error('[Abhasa Voice] Failed to restart:', err.message);
                    }
                  }
                }, 500);
              }
            }
          }
        }, backoffTime);
      } else {
        setIsListening(false);
        setStatus('Stopped');
      }
    };

    recognition.onerror = (event) => {
      console.log('[Abhasa Voice] Error:', event.error);
      
      if (event.error === 'not-allowed') {
        setStatus('❌ Microphone Denied');
        showFeedback('Please allow microphone access in browser settings', 'error');
        isListeningRef.current = false;
      } else if (event.error === 'no-speech') {
        // This is normal - just means silence was detected
        noSpeechCountRef.current++;
        // After too many no-speech errors, show a hint but keep listening
        if (noSpeechCountRef.current > 3 && noSpeechCountRef.current % 3 === 0) {
          setStatus('🎤 Listening... (speak clearly)');
        }
        // Recognition will auto-restart via onend handler
      } else if (event.error === 'aborted') {
        console.log('[Abhasa Voice] Aborted - will restart');
        // Will restart via onend handler
      } else if (event.error === 'network') {
        setStatus('⚠️ Network error');
        showFeedback('Speech recognition requires internet. Check connection.', 'error');
        // Try to restart after a delay
        setTimeout(() => {
          if (isListeningRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch (e) {
              console.log('[Abhasa Voice] Restart after network error failed');
            }
          }
        }, 2000);
      } else if (event.error === 'audio-capture') {
        setStatus('❌ No microphone');
        showFeedback('Microphone not detected. Check your mic settings.', 'error');
      } else if (event.error === 'service-not-allowed') {
        setStatus('❌ Service denied');
        showFeedback('Speech recognition blocked. Try using HTTPS.', 'error');
      } else {
        setStatus(`Error: ${event.error}`);
        console.log('[Abhasa Voice] Unknown error:', event.error);
      }
    };

    recognition.onspeechstart = () => {
      console.log('[Abhasa Voice] >>> SPEECH DETECTED! <<<');
      setStatus('🗣️ Hearing you...');
      noSpeechCountRef.current = 0;
    };

    recognition.onspeechend = () => {
      console.log('[Abhasa Voice] Speech ended, processing...');
      setStatus('⏳ Processing...');
    };

    recognition.onaudiostart = () => {
      console.log('[Abhasa Voice] Audio capture active');
    };

    recognition.onsoundstart = () => {
      console.log('[Abhasa Voice] Sound detected');
    };

    recognition.onresult = (event) => {
      console.log('[Abhasa Voice] >>> GOT RESULT <<<', event.results.length, 'results');
      
      // Reset no-speech counter on any result
      noSpeechCountRef.current = 0;
      
      let finalTranscript = '';
      let interimTranscript = '';
      let bestConfidence = 0;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        
        // Try all alternatives if primary is empty
        let bestText = '';
        let bestAltConfidence = 0;
        
        for (let j = 0; j < result.length; j++) {
          const alt = result[j];
          const text = alt.transcript.toLowerCase().trim();
          const confidence = alt.confidence || 0;
          
          console.log(`[Abhasa Voice] Result ${i}, Alt ${j}: "${text}" (confidence: ${(confidence * 100).toFixed(1)}%, final: ${result.isFinal})`);
          
          // Pick the best non-empty alternative
          if (text && (confidence > bestAltConfidence || !bestText)) {
            bestText = text;
            bestAltConfidence = confidence;
          }
        }
        
        // Skip completely empty results
        if (!bestText) {
          console.log('[Abhasa Voice] Skipping empty result');
          continue;
        }
        
        bestConfidence = Math.max(bestConfidence, bestAltConfidence);
        
        if (result.isFinal) {
          finalTranscript += bestText + ' ';
        } else {
          interimTranscript += bestText + ' ';
        }
      }

      const displayText = (finalTranscript || interimTranscript).trim();
      if (displayText) {
        setTranscript(displayText);
        console.log('[Abhasa Voice] Transcript:', displayText, 'Confidence:', (bestConfidence * 100).toFixed(1) + '%');
      }

      // Minimum confidence threshold - accept anything with some text
      // (confidence may be 0 for interim results which is fine)
      if (finalTranscript.trim()) {
        // Final result - process immediately
        clearTimeout(interimTimerRef.current);
        const newText = finalTranscript.trim();
        console.log('[Abhasa Voice] Processing FINAL:', newText);
        processCommand(newText);
        lastProcessedTextRef.current = '';
      } else if (interimTranscript.trim()) {
        // Interim result - process after short pause
        clearTimeout(interimTimerRef.current);
        const textToProcess = interimTranscript.trim();
        interimTimerRef.current = setTimeout(() => {
          if (textToProcess !== lastProcessedTextRef.current) {
            console.log('[Abhasa Voice] Processing INTERIM:', textToProcess);
            processCommand(textToProcess);
            lastProcessedTextRef.current = textToProcess;
          }
        }, 500); // Slightly reduced delay for faster response
      }
    };

    return recognition;
  }, []);

  // Show feedback message
  const showFeedback = useCallback((message, type = 'info') => {
    setFeedbackMessage({ text: message, type });
    setTimeout(() => setFeedbackMessage(''), 2000);
  }, []);

  // Speak feedback
  const speak = useCallback((text) => {
    if (synthRef.current) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.1;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      synthRef.current.speak(utterance);
    }
  }, []);

  // Sort commands by phrase length (longest first) for greedy matching
  const sortedCommands = React.useMemo(() => 
    Object.entries(VOICE_COMMANDS).sort((a, b) => b[0].length - a[0].length),
  []);

  // Perform click at position
  const performClick = (x, y, isDouble = false) => {
    const element = document.elementFromPoint(x, y);
    if (!element) return;

    let clickTarget = element;
    let parent = element;
    for (let i = 0; i < 5; i++) {
      if (!parent) break;
      if (parent.tagName === 'A' || parent.tagName === 'BUTTON' || 
          parent.onclick || parent.getAttribute('role') === 'button') {
        clickTarget = parent;
        break;
      }
      parent = parent.parentElement;
    }

    const eventOptions = {
      view: window,
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: 1
    };

    clickTarget.dispatchEvent(new MouseEvent('mousedown', eventOptions));
    clickTarget.dispatchEvent(new MouseEvent('mouseup', eventOptions));
    clickTarget.dispatchEvent(new MouseEvent('click', eventOptions));

    if (isDouble) {
      clickTarget.dispatchEvent(new MouseEvent('dblclick', eventOptions));
    }

    if (clickTarget.tagName === 'A' && clickTarget.href) {
      clickTarget.click();
    }

    if (clickTarget.tagName === 'INPUT' || clickTarget.tagName === 'TEXTAREA') {
      clickTarget.focus();
    }
  };

  // Perform right click
  const performRightClick = (x, y) => {
    const element = document.elementFromPoint(x, y);
    if (element) {
      element.dispatchEvent(new MouseEvent('contextmenu', {
        view: window,
        bubbles: true,
        cancelable: true,
        clientX: x,
        clientY: y
      }));
    }
  };

  // Execute action based on command (MUST be defined before processCommand)
  const executeAction = useCallback((action, input = '') => {
    console.log('[Abhasa Voice] Executing:', action, input);
    showFeedback(`Executing: ${action}${input ? ` - ${input}` : ''}`, 'success');

    switch (action) {
      // Scrolling
      case 'scrollDown':
        window.scrollBy({ top: 300, behavior: 'smooth' });
        break;
      case 'scrollUp':
        window.scrollBy({ top: -300, behavior: 'smooth' });
        break;
      case 'pageDown':
        window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
        break;
      case 'pageUp':
        window.scrollBy({ top: -window.innerHeight * 0.8, behavior: 'smooth' });
        break;
      case 'scrollTop':
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      case 'scrollBottom':
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        break;

      // Browser navigation
      case 'goBack':
        window.history.back();
        break;
      case 'goForward':
        window.history.forward();
        break;
      case 'refresh':
        window.location.reload();
        break;

      // Clicking
      case 'click':
        performClick(cursorPosRef.current.x, cursorPosRef.current.y);
        break;
      case 'doubleClick':
        performClick(cursorPosRef.current.x, cursorPosRef.current.y, true);
        break;
      case 'rightClick':
        performRightClick(cursorPosRef.current.x, cursorPosRef.current.y);
        break;

      // Tab management
      case 'newTab':
        browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'newTab' });
        break;
      case 'closeTab':
        browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'closeTab' });
        break;
      case 'nextTab':
        browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'nextTab' });
        break;
      case 'prevTab':
        browser.runtime.sendMessage({ type: 'VOICE_COMMAND', action: 'prevTab' });
        break;

      // Zoom
      case 'zoomIn':
        document.body.style.zoom = (parseFloat(document.body.style.zoom || 1) + 0.1).toString();
        break;
      case 'zoomOut':
        document.body.style.zoom = (parseFloat(document.body.style.zoom || 1) - 0.1).toString();
        break;
      case 'resetZoom':
        document.body.style.zoom = '1';
        break;

      // Reading
      case 'readPage':
        const pageText = document.body.innerText.substring(0, 5000);
        speak(pageText);
        break;
      case 'stopReading':
        synthRef.current?.cancel();
        break;

      // Search
      case 'search':
        if (input) {
          window.open(`https://www.google.com/search?q=${encodeURIComponent(input)}`, '_blank');
          speak(`Searching for ${input}`);
        }
        break;
      case 'findOnPage':
        if (input && window.find) {
          window.find(input);
          speak(`Finding ${input}`);
        }
        break;

      // Control - stopListening will be handled separately
      case 'stopListening':
      case 'pause':
        isListeningRef.current = false;
        setIsListening(false);
        clearTimeout(restartTimerRef.current);
        if (recognitionRef.current) {
          recognitionRef.current.stop();
        }
        setStatus('Stopped');
        showFeedback('Voice commands paused', 'info');
        break;

      default:
        console.log('[Abhasa Voice] Unknown action:', action);
    }
  }, [speak, showFeedback]);

  // Process voice command - handles multiple commands in a single transcript
  const processCommand = useCallback((transcript) => {
    console.log('[Abhasa Voice] ====== PROCESSING COMMAND ======');
    console.log('[Abhasa Voice] Input:', transcript);
    
    let remaining = transcript.trim().toLowerCase();
    let foundAny = false;

    // First try exact matching
    while (remaining.length > 0) {
      let earliestIndex = Infinity;
      let earliestPhrase = null;
      let earliestConfig = null;

      for (const [phrase, config] of sortedCommands) {
        const index = remaining.indexOf(phrase);
        if (index !== -1 && (index < earliestIndex || (index === earliestIndex && phrase.length > earliestPhrase.length))) {
          earliestIndex = index;
          earliestPhrase = phrase;
          earliestConfig = config;
        }
      }

      if (!earliestPhrase) break;

      foundAny = true;
      console.log('[Abhasa Voice] MATCHED:', earliestPhrase);
      setLastCommand(earliestPhrase);
      showFeedback(`Command: "${earliestPhrase}"`, 'success');

      if (earliestConfig.needsInput) {
        const afterPhrase = remaining.substring(earliestIndex + earliestPhrase.length).trim();
        let inputEnd = afterPhrase.length;
        for (const [otherPhrase] of sortedCommands) {
          const nextIdx = afterPhrase.indexOf(otherPhrase);
          if (nextIdx !== -1 && nextIdx < inputEnd) {
            inputEnd = nextIdx;
          }
        }
        const input = afterPhrase.substring(0, inputEnd).trim();
        if (input) {
          executeAction(earliestConfig.action, input);
        } else {
          showFeedback(`Say "${earliestPhrase}" followed by your query`, 'info');
        }
        remaining = afterPhrase.substring(inputEnd).trim();
      } else {
        executeAction(earliestConfig.action);
        remaining = remaining.substring(earliestIndex + earliestPhrase.length).trim();
      }
    }

    // If no exact match, try fuzzy matching for common variations
    if (!foundAny && remaining) {
      console.log('[Abhasa Voice] No exact match, trying fuzzy...');
      
      // Common variations/mishearings - order matters (check longer first)
      const fuzzyMap = [
        // Multi-word patterns first
        ['scroll down', 'scrollDown'],
        ['scroll up', 'scrollUp'],
        ['go back', 'goBack'],
        ['go forward', 'goForward'],
        ['close tab', 'closeTab'],
        ['new tab', 'newTab'],
        ['next tab', 'nextTab'],
        ['zoom in', 'zoomIn'],
        ['zoom out', 'zoomOut'],
        // Single word patterns
        ['scrolling', 'scrollDown'],
        ['scroll', 'scrollDown'],
        ['down', 'scrollDown'],
        ['up', 'scrollUp'],
        ['top', 'scrollTop'],
        ['bottom', 'scrollBottom'],
        ['back', 'goBack'],
        ['forward', 'goForward'],
        ['refresh', 'refresh'],
        ['reload', 'refresh'],
        ['click', 'click'],
        ['tap', 'click'],
        ['next', 'nextTab'],
        ['previous', 'prevTab'],
        ['close', 'closeTab'],
        ['open', 'newTab'],
        ['zoom', 'zoomIn'],
        ['bigger', 'zoomIn'],
        ['smaller', 'zoomOut'],
        ['read', 'readPage'],
        ['stop', 'stopReading'],
      ];

      for (const [keyword, action] of fuzzyMap) {
        if (remaining.includes(keyword)) {
          console.log('[Abhasa Voice] FUZZY MATCHED:', keyword, '->', action);
          setLastCommand(keyword);
          showFeedback(`Command: "${keyword}"`, 'success');
          executeAction(action);
          foundAny = true;
          break;
        }
      }
    }

    if (!foundAny) {
      console.log('[Abhasa Voice] No command matched for:', transcript);
      showFeedback(`Heard: "${transcript}" (no command matched)`, 'info');
    }
  }, [sortedCommands, showFeedback, executeAction]);

  // Start listening
  const startListening = useCallback(async () => {
    // First, explicitly request microphone permission and keep stream alive
    try {
      console.log('[Abhasa Voice] Requesting microphone permission...');
      
      // Request audio with specific constraints for speech recognition
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000 // Optimal for speech recognition
        } 
      });
      
      console.log('[Abhasa Voice] Microphone access granted!');
      
      // Keep the stream reference (don't close it - helps with some browsers)
      audioStreamRef.current = stream;
      
      // Check if we're getting audio
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      microphone.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);
      const avgVolume = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
      console.log('[Abhasa Voice] Initial audio level:', avgVolume);
      
      // Don't close the audio context - keep it ready
      // audioContext.close(); // Removed - keeping alive helps
      
    } catch (err) {
      console.error('[Abhasa Voice] Microphone permission denied:', err);
      setStatus('❌ Microphone access needed');
      showFeedback('Please allow microphone access and refresh the page', 'error');
      return;
    }

    // Create new recognition instance for fresh start
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
    }
    recognitionRef.current = initializeRecognition();
    
    if (recognitionRef.current) {
      try {
        isListeningRef.current = true;
        noSpeechCountRef.current = 0;
        recognitionRef.current.start();
        console.log('[Abhasa Voice] Recognition started successfully');
        showFeedback('Voice commands activated - try saying "scroll down"', 'success');
      } catch (e) {
        console.log('[Abhasa Voice] Start error:', e.message);
        // If already running, that's ok
        if (e.message.includes('already started')) {
          console.log('[Abhasa Voice] Already running');
          isListeningRef.current = true;
        } else {
          // Try to recreate and start again
          setTimeout(() => {
            if (isListeningRef.current) {
              recognitionRef.current = initializeRecognition();
              try {
                recognitionRef.current?.start();
              } catch (err) {
                console.error('[Abhasa Voice] Failed to start after retry:', err.message);
              }
            }
          }, 300);
        }
      }
    }
  }, [initializeRecognition, showFeedback]);

  // Stop listening
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    clearTimeout(restartTimerRef.current);
    clearTimeout(interimTimerRef.current);
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore
      }
    }
    
    // Stop audio stream
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      audioStreamRef.current = null;
    }
    
    setStatus('Stopped');
    showFeedback('Voice commands paused', 'info');
  }, [showFeedback]);

  // Listen for activation state from storage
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
      // Handle transcripts from offscreen document (via background)
      if (message.type === 'VOICE_TRANSCRIPT' && message.transcript) {
        console.log('[Abhasa Voice] Received transcript from offscreen:', message.transcript);
        setTranscript(message.transcript);
        
        if (message.isFinal) {
          processCommand(message.transcript);
        } else {
          // Process interim after delay
          clearTimeout(interimTimerRef.current);
          interimTimerRef.current = setTimeout(() => {
            if (message.transcript !== lastProcessedTextRef.current) {
              processCommand(message.transcript);
              lastProcessedTextRef.current = message.transcript;
            }
          }, 500);
        }
      }
      // Handle status from offscreen
      if (message.type === 'VOICE_STATUS') {
        if (message.status === 'listening') {
          setIsListening(true);
          setStatus('🎤 Listening...');
        } else if (message.status === 'stopped') {
          setIsListening(false);
          setStatus('Stopped');
        }
      }
    };

    browser.storage.onChanged.addListener(storageListener);
    browser.runtime.onMessage.addListener(messageListener);

    return () => {
      browser.storage.onChanged.removeListener(storageListener);
      browser.runtime.onMessage.removeListener(messageListener);
    };
  }, [processCommand]);

  // Start/Stop based on isActive
  useEffect(() => {
    if (isActive) {
      console.log('[Abhasa Voice] Activating...');
      startListening();
    } else {
      console.log('[Abhasa Voice] Deactivating...');
      stopListening();
    }
  }, [isActive, startListening, stopListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimeout(interimTimerRef.current);
      clearTimeout(restartTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore
        }
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
      }
      synthRef.current?.cancel();
    };
  }, []);

  // Save voice stats to storage
  useEffect(() => {
    if (isActive) {
      browser.storage.local.set({
        voiceStats: {
          isListening,
          lastCommand,
          status
        }
      }).catch(() => {});
    }
  }, [isActive, isListening, lastCommand, status]);

  // Don't render if not active
  if (!isActive) return null;

  const statusColor = 
    status === 'Listening...' ? '#22c55e' :
    status.includes('Error') || status.includes('Denied') ? '#ef4444' : '#f59e0b';

  return (
    <>
      {/* Voice Command Status Box */}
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
        border: '1px solid rgba(34, 197, 94, 0.3)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.05) inset',
        pointerEvents: 'auto',
        minWidth: '200px',
        maxWidth: '280px'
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
              animation: isListening ? 'abhasa-voice-pulse 1s infinite' : 'none'
            }} />
            <span style={{ 
              fontWeight: 700, 
              fontSize: '11px',
              background: 'linear-gradient(135deg, #86efac 0%, #22c55e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '0.5px'
            }}>
              🎤 VOICE
            </span>
          </div>
          <span style={{ 
            fontSize: '9px', 
            color: '#666',
            padding: '2px 6px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '4px'
          }}>
            {status}
          </span>
        </div>

        {/* Transcript */}
        {transcript && (
          <div style={{
            padding: '8px 10px',
            background: 'rgba(34, 197, 94, 0.1)',
            borderRadius: '8px',
            marginBottom: '8px',
            fontSize: '12px',
            color: '#86efac',
            fontStyle: 'italic'
          }}>
            "{transcript}"
          </div>
        )}

        {/* Last Command */}
        {lastCommand && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 10px',
            background: 'rgba(255,255,255,0.03)',
            borderRadius: '10px'
          }}>
            <div>
              <div style={{ fontSize: '9px', color: '#888', marginBottom: '2px' }}>LAST COMMAND</div>
              <div style={{ 
                fontSize: '13px', 
                fontWeight: 600,
                color: '#fff',
                textTransform: 'capitalize'
              }}>
                {lastCommand}
              </div>
            </div>
            <div style={{
              fontSize: '18px'
            }}>
              ✓
            </div>
          </div>
        )}

        {/* Feedback Message */}
        {feedbackMessage && (
          <div style={{
            marginTop: '8px',
            padding: '6px 10px',
            background: feedbackMessage.type === 'error' ? 'rgba(239, 68, 68, 0.2)' : 
                       feedbackMessage.type === 'success' ? 'rgba(34, 197, 94, 0.2)' : 
                       'rgba(59, 130, 246, 0.2)',
            borderRadius: '6px',
            fontSize: '11px',
            color: feedbackMessage.type === 'error' ? '#fca5a5' : 
                   feedbackMessage.type === 'success' ? '#86efac' : '#93c5fd'
          }}>
            {feedbackMessage.text}
          </div>
        )}
      </div>

      {/* Microphone listening indicator */}
      {isListening && (
        <div style={{
          position: 'fixed',
          top: '16px',
          right: '16px',
          zIndex: 2147483647,
          background: 'rgba(34, 197, 94, 0.9)',
          color: '#fff',
          padding: '8px 14px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          boxShadow: '0 4px 12px rgba(34, 197, 94, 0.4)',
          animation: 'abhasa-voice-pulse 2s infinite'
        }}>
          <span style={{ fontSize: '16px' }}>🎙️</span>
          Listening...
        </div>
      )}

      {/* CSS Keyframes */}
      <style>{`
        @keyframes abhasa-voice-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.02); }
        }
      `}</style>
    </>
  );
}

// Export available commands for documentation
export { VOICE_COMMANDS };
