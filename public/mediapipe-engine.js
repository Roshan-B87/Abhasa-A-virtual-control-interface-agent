// This script runs in the MAIN world context where MediaPipe works
// It communicates with the content script via custom events

(async function() {
  'use strict';
  
  console.log('[Abhasa Engine] Main world engine loaded');

  // State
  let gestureRecognizer = null;
  let video = null;
  let stream = null;
  let animationFrameId = null;
  let isRunning = false;

  // Load MediaPipe from CDN (works in main world)
  async function loadMediaPipe() {
    console.log('[Abhasa Engine] Loading MediaPipe...');
    
    // Check if already loaded
    if (window.FilesetResolver && window.GestureRecognizer) {
      console.log('[Abhasa Engine] MediaPipe already loaded');
      return;
    }
    
    // Load the vision tasks module from CDN
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
      script.type = 'module';
      
      // For module scripts, we need a different approach
      const moduleScript = document.createElement('script');
      moduleScript.type = 'module';
      moduleScript.textContent = `
        import { FilesetResolver, GestureRecognizer, DrawingUtils } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
        window.FilesetResolver = FilesetResolver;
        window.GestureRecognizer = GestureRecognizer;
        window.DrawingUtils = DrawingUtils;
        window.dispatchEvent(new Event('mediapipe-loaded'));
      `;
      
      window.addEventListener('mediapipe-loaded', () => {
        console.log('[Abhasa Engine] MediaPipe loaded successfully');
        resolve();
      }, { once: true });
      
      document.head.appendChild(moduleScript);
      
      // Timeout fallback
      setTimeout(() => reject(new Error('MediaPipe load timeout')), 15000);
    });
  }

  // Initialize gesture recognizer
  async function initRecognizer() {
    console.log('[Abhasa Engine] Initializing recognizer...');
    
    const vision = await window.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );
    
    gestureRecognizer = await window.GestureRecognizer.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task',
        delegate: 'GPU'
      },
      runningMode: 'VIDEO',
      numHands: 2
    });
    
    console.log('[Abhasa Engine] Recognizer initialized');
    sendEvent('engine-ready', {});
  }

  // Start camera
  async function startCamera() {
    console.log('[Abhasa Engine] Starting camera...');
    
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false
      });
      
      video = document.createElement('video');
      video.style.cssText = 'position:fixed;top:-9999px;left:-9999px;';
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      document.body.appendChild(video);
      
      video.srcObject = stream;
      
      await new Promise((resolve) => {
        video.onloadedmetadata = () => {
          video.play().then(resolve);
        };
      });
      
      console.log('[Abhasa Engine] Camera started');
      sendEvent('camera-started', {});
      
    } catch (error) {
      console.error('[Abhasa Engine] Camera error:', error);
      sendEvent('engine-error', { message: error.message, type: 'camera' });
      throw error;
    }
  }

  // Detection loop
  function detectGestures() {
    if (!isRunning || !video || !gestureRecognizer) {
      return;
    }
    
    if (video.readyState >= 2) {
      try {
        const results = gestureRecognizer.recognizeForVideo(video, performance.now());
        
        if (results.gestures && results.gestures.length > 0) {
          const gesture = results.gestures[0][0];
          sendEvent('gesture-detected', {
            gesture: gesture.categoryName,
            confidence: Math.round(gesture.score * 100),
            landmarks: results.landmarks
          });
        } else {
          sendEvent('gesture-detected', {
            gesture: 'None',
            confidence: 0,
            landmarks: []
          });
        }
      } catch (error) {
        console.error('[Abhasa Engine] Detection error:', error);
      }
    }
    
    animationFrameId = requestAnimationFrame(detectGestures);
  }

  // Start engine
  async function start() {
    if (isRunning) return;
    
    console.log('[Abhasa Engine] Starting...');
    sendEvent('engine-status', { status: 'Loading MediaPipe...' });
    
    try {
      await loadMediaPipe();
      sendEvent('engine-status', { status: 'Initializing AI...' });
      
      await initRecognizer();
      sendEvent('engine-status', { status: 'Starting camera...' });
      
      await startCamera();
      
      isRunning = true;
      sendEvent('engine-status', { status: 'Active & Detecting' });
      detectGestures();
      
    } catch (error) {
      console.error('[Abhasa Engine] Start error:', error);
      sendEvent('engine-error', { message: error.message });
      sendEvent('engine-status', { status: `Error: ${error.message}` });
    }
  }

  // Stop engine
  function stop() {
    console.log('[Abhasa Engine] Stopping...');
    isRunning = false;
    
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
    
    if (video) {
      video.srcObject = null;
      video.remove();
      video = null;
    }
    
    sendEvent('engine-status', { status: 'Stopped' });
    sendEvent('gesture-detected', { gesture: 'None', confidence: 0, landmarks: [] });
  }

  // Send event to content script
  function sendEvent(type, data) {
    window.dispatchEvent(new CustomEvent('abhasa-engine-event', {
      detail: { type, ...data }
    }));
  }

  // Listen for commands from content script
  window.addEventListener('abhasa-command', (event) => {
    const { command } = event.detail;
    console.log('[Abhasa Engine] Command received:', command);
    
    switch (command) {
      case 'start':
        start();
        break;
      case 'stop':
        stop();
        break;
    }
  });

  // Notify content script that engine is ready to receive commands
  sendEvent('engine-loaded', {});
  console.log('[Abhasa Engine] Ready for commands');
})();
