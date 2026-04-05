import { browser } from 'wxt/browser';

export default defineBackground(() => {
  console.log('[Abhasa] Background worker initialized');

  // Set up side panel behavior - open on action click
  if (browser.sidePanel && browser.sidePanel.setPanelBehavior) {
    browser.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch((error) => console.error('[Abhasa] SidePanel error:', error));
  }

  // Handle messages from content scripts and sidepanel
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('[Abhasa] Message received:', message);

    if (message.type === 'GET_STATE') {
      browser.storage.local.get(['isActive', 'voiceActive', 'settings']).then((result) => {
        sendResponse({
          isActive: result.isActive || false,
          voiceActive: result.voiceActive || false,
          settings: result.settings || {}
        });
      });
      return true;
    }

    if (message.type === 'SET_ACTIVE') {
      browser.storage.local.set({ isActive: message.value }).then(() => {
        browser.tabs.query({}).then((tabs) => {
          tabs.forEach((tab) => {
            if (tab.id) {
              browser.tabs.sendMessage(tab.id, {
                type: 'TOGGLE_ACTIVE',
                isActive: message.value
              }).catch(() => {});
            }
          });
        });
        sendResponse({ success: true });
      });
      return true;
    }

    // Handle voice commands for tab management
    if (message.type === 'VOICE_COMMAND') {
      handleVoiceCommand(message.action, sender);
      return false;
    }

    return false;
  });

  // Voice command handler for tab operations
  async function handleVoiceCommand(action, sender) {
    console.log('[Abhasa] Voice command:', action);
    
    try {
      switch (action) {
        case 'newTab':
          await browser.tabs.create({});
          break;
          
        case 'closeTab':
          if (sender.tab?.id) {
            await browser.tabs.remove(sender.tab.id);
          }
          break;
          
        case 'nextTab': {
          const tabs = await browser.tabs.query({ currentWindow: true });
          const currentTab = tabs.find(t => t.active);
          if (currentTab) {
            const nextIndex = (currentTab.index + 1) % tabs.length;
            const nextTab = tabs[nextIndex];
            if (nextTab?.id) {
              await browser.tabs.update(nextTab.id, { active: true });
            }
          }
          break;
        }
        
        case 'prevTab': {
          const tabs = await browser.tabs.query({ currentWindow: true });
          const currentTab = tabs.find(t => t.active);
          if (currentTab) {
            const prevIndex = (currentTab.index - 1 + tabs.length) % tabs.length;
            const prevTab = tabs[prevIndex];
            if (prevTab?.id) {
              await browser.tabs.update(prevTab.id, { active: true });
            }
          }
          break;
        }
        
        default:
          console.log('[Abhasa] Unknown voice command:', action);
      }
    } catch (error) {
      console.error('[Abhasa] Voice command error:', error);
    }
  }

  // Initialize default state on install
  browser.runtime.onInstalled.addListener(() => {
    browser.storage.local.get(['isActive']).then((result) => {
      if (result.isActive === undefined) {
        browser.storage.local.set({
          isActive: false,
          voiceActive: false,
          settings: {
            sensitivity: 50,
            soundEnabled: true,
            detectionDelay: 100,
            smoothing: 70
          },
          stats: {
            hands: 0,
            confidence: 0,
            fps: 0,
            clicks: 0
          }
        });
      }
    });
  });
});