import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PREVIEW_PORT = 4182;
const CDP_PORT = 9260;
const TEMP_USER_DATA = path.join(os.tmpdir(), 'chrome_suposhit_' + Date.now());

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
  fs.mkdirSync(TEMP_USER_DATA, { recursive: true });

  const previewProc = spawn('npx.cmd', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], {
    shell: true,
  });
  await sleep(3000);

  const chromeProc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    `--user-data-dir=${TEMP_USER_DATA}`,
    '--window-size=1440,1100',
    `http://127.0.0.1:${PREVIEW_PORT}/login`,
  ]);
  await sleep(3000);

  try {
    const list = await getJSON(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const page = list.find((t) => t.type === 'page') || list[0];
    const ws = new globalThis.WebSocket(page.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let id = 1;
    const pendingRequests = new Map();
    const eventListeners = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(typeof event.data === 'string' ? event.data : event.toString());
      if (msg.id && pendingRequests.has(msg.id)) {
        const resolve = pendingRequests.get(msg.id);
        pendingRequests.delete(msg.id);
        resolve(msg);
      } else if (msg.method && eventListeners.has(msg.method)) {
        eventListeners.get(msg.method)(msg.params);
      }
    };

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
      return res.result?.result?.value;
    }

    await send('Page.enable');
    await send('Runtime.enable');

    // Wait for Page.loadEventFired or poll window.location.href
    console.log('Navigating and waiting for load...');
    await send('Page.navigate', { url: `http://127.0.0.1:${PREVIEW_PORT}/login` });
    
    // Poll until origin is not null
    for (let i = 0; i < 20; i++) {
      await sleep(500);
      const origin = await evalJs('window.location.origin');
      console.log(`Poll ${i}: origin = ${origin}`);
      if (origin && origin !== 'null') break;
    }

    const testStorage = await evalJs(`(() => {
      try {
        localStorage.setItem('test_key', 'test_value');
        const val = localStorage.getItem('test_key');
        return { success: true, val, origin: window.location.origin };
      } catch (e) {
        return { success: false, error: e.message, origin: window.location.origin };
      }
    })()`);

    console.log('Storage test result:', testStorage);

    ws.close();
    chromeProc.kill();
    previewProc.kill();
  } catch (err) {
    console.error('Test error:', err);
  } finally {
    spawn('taskkill', ['/F', '/IM', 'chrome.exe', '/T'], { shell: true });
  }
}

main();
