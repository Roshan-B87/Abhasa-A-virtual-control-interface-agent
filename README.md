# Abhasa - Virtual Control Interface Agent

A Chrome extension that enables hands-free browser control through **hand gestures** and **voice commands** using MediaPipe and Web Speech API.

## 🌟 Features

### ✋ Hand Gesture Control
- **Virtual cursor** controlled by hand movements
- **Pinch to click** - Thumb + Index finger
- **Scroll gestures** - Up/down hand movements
- **Real-time hand tracking** with visual feedback
- Low latency gesture recognition

### 🎤 Voice Command Control
- **Natural language commands** for browsing
- **Smart search** - "search for cats", "google weather"
- **Navigation** - "scroll down", "go back", "refresh"
- **Tab management** - "new tab", "close tab", "next tab"
- **Website shortcuts** - "open youtube", "go to github"
- **Continuous listening** with auto-restart

## 🚀 Installation

### Development Mode

1. **Clone the repository**
   ```bash
   git clone https://github.com/Roshan-B87/Abhasa-A-virtual-control-interface-agent.git
   cd abhasa-wxt
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development build**
   ```bash
   npm run dev
   ```

4. **Load in Chrome**
   - Open `chrome://extensions/`
   - Enable **Developer mode**
   - Click **Load unpacked**
   - Select `.output/chrome-mv3` folder

### Production Build

```bash
npm run build
```

The production build will be in `.output/chrome-mv3` directory.

## 🎮 Usage

### Hand Gestures
1. Click the **Abhasa extension icon** in Chrome toolbar
2. Open the **Side Panel**
3. Toggle **"Hand Gestures"** ON
4. Allow camera permission when prompted
5. Use your hand in front of the camera:
   - **Move hand** → Move cursor
   - **Pinch (thumb + index)** → Click
   - **Palm up/down** → Scroll

### Voice Commands
1. Toggle **"Voice Commands"** ON in the Side Panel
2. Allow microphone permission when prompted
3. Speak commands naturally:

#### Navigation Commands
- `scroll down` / `down` / `go down`
- `scroll up` / `up` / `go up`
- `page down` / `page up`
- `top` / `go to top`
- `bottom` / `go to bottom`
- `back` / `go back`
- `forward` / `go forward`
- `refresh` / `reload`

#### Search Commands
- `search for [query]` → Google search
- `google [query]` → Google search
- `look up [query]` → Google search
- `find [query]` → Google search

#### Website Commands
- `open [website]` → Open website (e.g., "open youtube")
- `go to [website]` → Navigate to site

#### Tab Commands
- `new tab` → Open new tab
- `close tab` / `close` → Close current tab
- `next tab` / `next` → Switch to next tab
- `previous tab` / `previous` → Switch to previous tab

#### Click Commands
- `click` / `tap` → Click at cursor position
- `double click` → Double click
- `right click` → Right click

#### Control Commands
- `stop` / `stop listening` / `pause` → Stop voice recognition
- `zoom in` / `zoom out` / `reset zoom`

## 🛠️ Technology Stack

- **Framework**: [WXT](https://wxt.dev/) - Chrome Extension framework
- **UI Library**: React + Tailwind CSS
- **Hand Tracking**: [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker)
- **Voice Recognition**: Web Speech API
- **Build Tool**: Vite

## 📁 Project Structure

```
abhasa-wxt/
├── entrypoints/          # Extension entry points
│   ├── background.js     # Service worker
│   ├── content.jsx       # Content script (main)
│   └── sidepanel/        # Side panel UI
├── src/
│   └── content/          # Content script components
│       ├── HandDetectionEngine.jsx    # Hand gesture logic
│       └── VoiceCommandEngineSimple.jsx # Voice command logic
├── public/
│   └── mediapipe-engine.js  # MediaPipe worker script
├── assets/               # Icons and images
└── wxt.config.ts         # Extension configuration
```

## 🎯 How It Works

### Hand Gesture Recognition
1. **MediaPipe Hands** detects 21 hand landmarks in real-time
2. Custom gesture classifier identifies pinch, scroll, and movement gestures
3. Gestures are converted to browser actions (click, scroll, move cursor)
4. Visual cursor overlay shows hand position

### Voice Command Processing
1. **Web Speech API** captures voice input continuously
2. Transcript is normalized and matched against command patterns
3. Commands trigger corresponding browser actions
4. Search queries are extracted and sent to Google
5. Auto-restart keeps listening active

## 🔒 Permissions

- `storage` - Save user preferences
- `activeTab` - Interact with current tab
- `tabs` - Manage tabs (open/close/switch)
- `sidePanel` - Display control panel
- `<all_urls>` - Access web pages for gesture/voice control

## 🐛 Troubleshooting

### Voice commands not working
- Ensure **microphone permission** is granted
- Test on **HTTPS sites** (Speech API works better)
- Check browser console for errors
- Verify you're speaking clearly and using valid commands

### Hand gestures laggy
- Ensure good **lighting conditions**
- Keep hand **centered in camera view**
- Close other apps using camera
- Use a **powerful device** (MediaPipe is CPU-intensive)

### Extension not loading
- Ensure `.output/chrome-mv3` folder exists after build
- Check Developer mode is enabled
- Look for errors in `chrome://extensions/`

## 🤝 Contributing

This project was built for a hackathon. Contributions are welcome!

## 📄 License

MIT

## 👨‍💻 Author

**Roshan Bhagat**

---

*Built with ❤️ for hands-free browsing*
