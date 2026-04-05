import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Abhasa - Virtual Click Control',
    description: 'Control your browser with hand gestures and voice commands',
    version: '1.0.0',
    permissions: ['storage', 'activeTab', 'sidePanel', 'tabs'],
    host_permissions: ['<all_urls>'],
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
    },
    web_accessible_resources: [
      {
        resources: ['wasm/*', 'icon/*', '*.wasm', '*.task', 'mediapipe-engine.js'],
        matches: ['<all_urls>']
      }
    ],
    side_panel: {
      default_path: 'sidepanel.html'
    },
    action: {
      default_title: 'Abhasa',
      default_icon: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        128: 'icon/128.png'
      }
    }
  },
  vite: () => ({
    plugins: [tailwindcss() as any],
  }),
});