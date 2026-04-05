import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wasmDir = path.join(__dirname, '..', 'public', 'wasm');

// Create directory if it doesn't exist
if (!fs.existsSync(wasmDir)) {
  fs.mkdirSync(wasmDir, { recursive: true });
  console.log('Created directory:', wasmDir);
}

const files = [
  {
    url: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.wasm',
    filename: 'vision_wasm_internal.wasm'
  },
  {
    url: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.js',
    filename: 'vision_wasm_internal.js'
  },
  {
    url: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/latest/gesture_recognizer.task',
    filename: 'gesture_recognizer.task'
  }
];

function downloadFile(url, filepath) {
  return new Promise((resolve, reject) => {
    console.log(`Downloading: ${path.basename(filepath)}`);
    
    const file = fs.createWriteStream(filepath);
    
    const request = (targetUrl) => {
      https.get(targetUrl, (response) => {
        // Handle redirects
        if (response.statusCode === 301 || response.statusCode === 302) {
          request(response.headers.location);
          return;
        }
        
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }
        
        const totalBytes = parseInt(response.headers['content-length'], 10);
        let downloadedBytes = 0;
        
        response.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          if (totalBytes) {
            const percent = Math.round((downloadedBytes / totalBytes) * 100);
            process.stdout.write(`\r  Progress: ${percent}%`);
          }
        });
        
        response.pipe(file);
        
        file.on('finish', () => {
          file.close();
          console.log(`\n  ✓ Downloaded: ${path.basename(filepath)}`);
          resolve();
        });
      }).on('error', (err) => {
        fs.unlink(filepath, () => {});
        reject(err);
      });
    };
    
    request(url);
  });
}

async function downloadAll() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   MediaPipe Assets Downloader          ║');
  console.log('╚════════════════════════════════════════╝\n');
  
  for (const file of files) {
    const filepath = path.join(wasmDir, file.filename);
    
    if (fs.existsSync(filepath)) {
      const stats = fs.statSync(filepath);
      if (stats.size > 0) {
        console.log(`⏭  Skipping (exists): ${file.filename}`);
        continue;
      }
    }
    
    try {
      await downloadFile(file.url, filepath);
    } catch (error) {
      console.error(`✗ Failed to download ${file.filename}:`, error.message);
      process.exit(1);
    }
  }
  
  console.log('\n✅ All MediaPipe assets downloaded successfully!');
  console.log(`📁 Location: ${wasmDir}`);
}

downloadAll();
