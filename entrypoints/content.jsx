import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { browser } from 'wxt/browser'; 
import HandDetectionEngine from '../src/content/HandDetectionEngine';
import VoiceCommandEngine from '../src/content/VoiceCommandEngineSimple';

export default defineContentScript({
  matches: ['<all_urls>'],

  async main(ctx) {
    console.log('[Abhasa] Content script loading...');

    // Inject the MediaPipe engine script into the main world
    const engineScript = document.createElement('script');
    engineScript.src = browser.runtime.getURL('mediapipe-engine.js');
    engineScript.type = 'text/javascript';
    (document.head || document.documentElement).appendChild(engineScript);
    
    console.log('[Abhasa] Hand detection engine injected!');

    // Create container for React UI
    const container = document.createElement('div');
    container.id = 'abhasa-engine-root';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2147483647;
    `;
    document.body.appendChild(container);

    const root = createRoot(container);
    root.render(
      <StrictMode>
        <HandDetectionEngine />
        <VoiceCommandEngine />
      </StrictMode>
    );

    console.log('[Abhasa] UI mounted (Hand + Voice)');
  },
});