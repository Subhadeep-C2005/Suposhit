import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = "C:\\Users\\subad\\.gemini\\antigravity\\brain\\b19430d7-5ace-40d1-be38-734a83bb5641";
const PREVIEW_PORT = 4259;
const CDP_PORT = 9272;

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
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

async function main() {
  console.log('================================================================');
  console.log('SUPOSHIT PHASE 8A: PWA & OFFLINE SCREENSHOT CAPTURE UTILITY');
  console.log('================================================================');

  console.log(`Starting Vite preview server on 127.0.0.1:${PREVIEW_PORT}...`);
  const previewProc = spawn('npx.cmd', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--bypass-lock'], {
    shell: true,
  });

  await sleep(3500);

  const chromeProfileDir = path.resolve('scratch', 'chrome_pwa_profile');
  if (!fs.existsSync(chromeProfileDir)) {
    fs.mkdirSync(chromeProfileDir, { recursive: true });
  }

  console.log(`Starting Chrome headless instance on port ${CDP_PORT}...`);
  const chromeProc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${chromeProfileDir}`,
    '--no-sandbox',
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,1000',
    `http://127.0.0.1:${PREVIEW_PORT}/login`,
  ]);

  await sleep(3500);

  let ws;
  let id = 1;
  const pendingRequests = new Map();

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const msgId = id++;
      pendingRequests.set(msgId, resolve);
      ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async function evalJs(expr) {
    const res = await send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
    });
    if (res.result?.exceptionDetails) {
      console.error('Eval error:', res.result.exceptionDetails);
      return null;
    }
    return res.result?.result?.value;
  }

  try {
    let list = null;
    for (let attempt = 1; attempt <= 12; attempt++) {
      try {
        list = await getJSON(`http://127.0.0.1:${CDP_PORT}/json/list`);
        if (list && list.length > 0) break;
      } catch (e) {
        await sleep(600);
      }
    }
    if (!list) {
      throw new Error(`Failed to connect to Chrome remote debugging port ${CDP_PORT}`);
    }
    const page = list.find((t) => t.type === 'page') || list[0];
    ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    ws.onmessage = (event) => {
      const msg = JSON.parse(typeof event.data === 'string' ? event.data : event.toString());
      if (msg.id && pendingRequests.has(msg.id)) {
        const resolve = pendingRequests.get(msg.id);
        pendingRequests.delete(msg.id);
        resolve(msg);
      }
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 980,
      deviceScaleFactor: 1,
      mobile: false,
    });

    console.log('Navigating initially to login page...');
    await send('Page.navigate', {
      url: `http://127.0.0.1:${PREVIEW_PORT}/login`,
    });
    await sleep(2500);

    console.log('Injecting Supervisor authentication session...');
    await evalJs(`(() => {
      try {
        localStorage.removeItem('suposhit_pwa_install_dismissed_until');
        localStorage.setItem('suposhit_token', 'mock_jwt_token_usr_sup_005');
        localStorage.setItem('suposhit_user', JSON.stringify({
          id: 'usr_sup_005',
          identifier: 'supervisor@suposhit.gov.in',
          mobile: '9876543214',
          name: 'Anjali Deshmukh',
          role: 'supervisor',
          designation: 'CDPO / District Supervisor',
          facility: 'Women & Child Development Office',
          jurisdiction: '48 Anganwadi Centers • District Rural',
          avatarInitials: 'AD',
        }));
        return { success: true };
      } catch (e) {
        return { success: false, error: e.message };
      }
    })()`);

    console.log('Navigating to Supervisor Dashboard (/overview)...');
    await send('Page.navigate', {
      url: `http://127.0.0.1:${PREVIEW_PORT}/overview`,
    });
    await sleep(4000);

    // Trigger beforeinstallprompt simulation so install prompt appears
    console.log('Simulating beforeinstallprompt event...');
    await evalJs(`(() => {
      const event = new Event('beforeinstallprompt');
      event.prompt = async () => {};
      event.userChoice = Promise.resolve({ outcome: 'dismissed' });
      window.dispatchEvent(event);
    })()`);
    await sleep(1500);

    // 1. Capture Desktop PWA Overview with Install Prompt
    console.log('1. Capturing pwa-desktop-overview.png...');
    const desktopImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'pwa-desktop-overview.png'), Buffer.from(desktopImg.result.data, 'base64'));
    console.log('[Captured] pwa-desktop-overview.png');

    // 2. Simulate Offline Mode
    console.log('2. Simulating Offline Mode transition...');
    await evalJs(`(() => {
      window.dispatchEvent(new Event('offline'));
    })()`);
    await sleep(1500);

    console.log('Capturing pwa-offline-mode.png...');
    const offlineImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'pwa-offline-mode.png'), Buffer.from(offlineImg.result.data, 'base64'));
    console.log('[Captured] pwa-offline-mode.png');

    // 3. Switch to Mobile Viewport (iPhone / Pixel: 390x844)
    console.log('3. Switching to Mobile Viewport (390x844)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await evalJs(`(() => {
      // restore online to show clean mobile install experience
      window.dispatchEvent(new Event('online'));
      const event = new Event('beforeinstallprompt');
      event.prompt = async () => {};
      event.userChoice = Promise.resolve({ outcome: 'dismissed' });
      window.dispatchEvent(event);
    })()`);
    await sleep(2500);

    console.log('Capturing pwa-mobile-install-view.png...');
    const mobileImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'pwa-mobile-install-view.png'), Buffer.from(mobileImg.result.data, 'base64'));
    console.log('[Captured] pwa-mobile-install-view.png');

    console.log('\n================================================================');
    console.log('ALL PHASE 8A SCREENSHOTS CAPTURED SUCCESSFULLY!');
    console.log('================================================================');
  } catch (err) {
    console.error('Screenshot capture failed:', err);
  } finally {
    if (ws) ws.close();
    try {
      chromeProc.kill();
      previewProc.kill();
    } catch {}
    process.exit(0);
  }
}

main();
