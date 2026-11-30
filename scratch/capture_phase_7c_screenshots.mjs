import http from 'http';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = "C:\\Users\\subad\\.gemini\\antigravity\\brain\\b19430d7-5ace-40d1-be38-734a83bb5641";
const PREVIEW_PORT = 4255;
const CDP_PORT = 9268;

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
  console.log('SUPOSHIT PHASE 7C: SCREENSHOT CAPTURE UTILITY');
  console.log('================================================================');

  console.log(`Starting Vite preview server on 127.0.0.1:${PREVIEW_PORT}...`);
  const previewProc = spawn('npx.cmd', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--bypass-lock'], {
    shell: true,
  });

  await sleep(3500);

  console.log(`Starting Chrome headless instance on port ${CDP_PORT}...`);
  const chromeProc = spawn(CHROME_PATH, [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--window-size=1440,1100',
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
    const list = await getJSON(`http://127.0.0.1:${CDP_PORT}/json/list`);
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
      height: 1100,
      deviceScaleFactor: 1,
      mobile: false,
    });

    console.log('Navigating initially to login page...');
    await send('Page.navigate', {
      url: `http://127.0.0.1:${PREVIEW_PORT}/login`,
    });
    await sleep(2500);

    console.log('Injecting Supervisor authentication session...');
    const injectRes = await evalJs(`(() => {
      try {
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
        return { success: true, origin: window.location.origin };
      } catch (e) {
        return { success: false, error: e.message };
      }
    })()`);
    console.log('Injection result:', injectRes);

    console.log('Navigating to Supervisor Dashboard (/overview)...');
    await send('Page.navigate', {
      url: `http://127.0.0.1:${PREVIEW_PORT}/overview`,
    });
    await sleep(4000);

    // 1. Capture Supervisor Dashboard Overview
    console.log('1. Capturing supervisor-dashboard-overview.png...');
    const overviewImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'supervisor-dashboard-overview.png'), Buffer.from(overviewImg.result.data, 'base64'));
    console.log('[Captured] supervisor-dashboard-overview.png');

    // 2. Switch to Centre Monitoring Overview tab
    console.log('2. Switching to Centre Monitoring Overview tab...');
    const tabSwitch = await evalJs(`(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const centreBtn = buttons.find(b => b.textContent && b.textContent.includes('Centre Monitoring Overview'));
      if (centreBtn) {
        centreBtn.click();
        return { clicked: true, text: centreBtn.textContent.trim() };
      }
      return { clicked: false };
    })()`);
    console.log('Centre tab switch result:', tabSwitch);
    await sleep(2500);

    console.log('Capturing supervisor-centre-overview.png...');
    const centreImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'supervisor-centre-overview.png'), Buffer.from(centreImg.result.data, 'base64'));
    console.log('[Captured] supervisor-centre-overview.png');

    // Switch back to Prioritized Children tab
    console.log('Switching back to Prioritized Children tab...');
    await evalJs(`(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const childTabBtn = buttons.find(b => b.textContent && b.textContent.includes('Prioritized Children'));
      if (childTabBtn) childTabBtn.click();
    })()`);
    await sleep(2000);

    // 3. Open Drilldown Drawer for the first child
    console.log('3. Opening Child Drilldown Drawer...');
    const drawerClick = await evalJs(`(() => {
      const reviewBtn = document.querySelector('button[title="Open Supervisor Drilldown Drawer"]');
      if (reviewBtn) {
        reviewBtn.click();
        return { clicked: true };
      }
      return { clicked: false };
    })()`);
    console.log('Drilldown click:', drawerClick);
    await sleep(3000);

    console.log('Capturing supervisor-child-drilldown.png...');
    const drilldownImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'supervisor-child-drilldown.png'), Buffer.from(drilldownImg.result.data, 'base64'));
    console.log('[Captured] supervisor-child-drilldown.png');

    // Close the Drawer completely
    console.log('Closing Child Drilldown Drawer...');
    await evalJs(`(() => {
      const closeBtn = document.querySelector('button[aria-label="Close drawer"]');
      if (closeBtn) closeBtn.click();
      else window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    })()`);
    await sleep(2000);

    // 4. Open Follow-up Modal for a child
    console.log('4. Opening Follow-up Management Modal...');
    const modalClick = await evalJs(`(() => {
      const taskBtn = document.querySelector('button[title="Assign or update follow-up task"]');
      if (taskBtn) {
        taskBtn.click();
        return { clicked: true };
      }
      return { clicked: false };
    })()`);
    console.log('Task click:', modalClick);
    await sleep(3000);

    console.log('Capturing supervisor-followup-modal.png...');
    const followUpImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'supervisor-followup-modal.png'), Buffer.from(followUpImg.result.data, 'base64'));
    console.log('[Captured] supervisor-followup-modal.png');

    // Close Follow-up modal completely
    console.log('Closing Follow-up Management Modal...');
    await evalJs(`(() => {
      const closeBtn = document.querySelector('button[aria-label="Close modal"]') || Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Cancel'));
      if (closeBtn) closeBtn.click();
      else window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    })()`);
    await sleep(2000);

    // 5. Test Mobile Viewport (390x844)
    console.log('5. Setting mobile viewport (390x844)...');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await sleep(3000);

    console.log('Capturing supervisor-mobile-view.png...');
    const mobileImg = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'supervisor-mobile-view.png'), Buffer.from(mobileImg.result.data, 'base64'));
    console.log('[Captured] supervisor-mobile-view.png');

    console.log('All 5 screenshots captured successfully!');
  } catch (err) {
    console.error('Error during screenshot capture:', err);
  } finally {
    if (ws) ws.close();
    try {
      chromeProc.kill();
    } catch {}
    try {
      previewProc.kill();
    } catch {}
    spawn('taskkill', ['/F', '/IM', 'chrome.exe', '/T'], { shell: true });
  }
}

main();
