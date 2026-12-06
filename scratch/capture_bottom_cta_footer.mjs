import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = "C:\\Users\\subad\\.gemini\\antigravity\\brain\\b19430d7-5ace-40d1-be38-734a83bb5641";
const CDP_PORT = 9295;
const targetMode = process.argv[2] || 'before'; // 'before' or 'after'

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function sendCDP(wsUrl, method, params = {}) {
  const WS = globalThis.WebSocket;
  return new Promise((resolve, reject) => {
    const ws = new WS(wsUrl);
    const id = Math.floor(Math.random() * 100000);
    ws.onopen = () => {
      ws.send(JSON.stringify({ id, method, params }));
    };
    ws.onmessage = (event) => {
      const resp = JSON.parse(event.data);
      if (resp.id === id) {
        ws.close();
        if (resp.error) reject(new Error(resp.error.message));
        else resolve(resp.result);
      }
    };
    ws.onerror = (err) => reject(err);
  });
}

async function main() {
  console.log(`Capturing ${targetMode.toUpperCase()} screenshot for bottom CTA and footer...`);
  const profileDir = path.resolve('scratch', `chrome_shot_profile_${targetMode}`);
  if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });

  const chromeProc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${profileDir}`,
    '--no-sandbox',
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,1100',
    'http://127.0.0.1:5173/',
  ]);

  await sleep(3500);

  try {
    const tabs = await getJSON(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targetTab = tabs.find((t) => t.type === 'page') || tabs[0];
    const wsUrl = targetTab.webSocketDebuggerUrl;

    await sendCDP(wsUrl, 'Page.enable');
    await sleep(2000);

    // Scroll to bottom CTA / footer
    await sendCDP(wsUrl, 'Runtime.evaluate', {
      expression: `
        const footer = document.querySelector('footer#contact') || document.querySelector('footer');
        if (footer) {
          footer.scrollIntoView({ behavior: 'instant', block: 'end' });
        } else {
          window.scrollTo(0, document.body.scrollHeight);
        }
      `,
    });
    await sleep(1500);

    // Capture screenshot
    const shot = await sendCDP(wsUrl, 'Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: false,
    });

    const outPath = path.join(ARTIFACT_DIR, `bottom-cta-footer-${targetMode}.png`);
    fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
    console.log(`Saved screenshot to: ${outPath}`);
  } finally {
    try {
      chromeProc.kill();
    } catch {}
  }
}

main().catch(console.error);
