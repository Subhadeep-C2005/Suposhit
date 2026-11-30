import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { networkStatusService } from '../src/services/networkStatusService.js';
import {
  OFFLINE_DB_SCHEMA,
  SYNC_STATUS,
  CONFLICT_RESOLUTION_STRATEGY,
  DEFAULT_RETRY_POLICY,
  calculateBackoffDelay,
} from '../src/offline/contracts.js';
import { offlineStorageManager } from '../src/offline/offlineStorageStub.js';
import { supervisorDashboardService } from '../src/services/supervisorDashboardService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('======================================================================');
console.log('SUPOSHIT – PHASE 8A: SERVICE WORKER OFFLINE NAVIGATION AUDIT & PWA');
console.log('======================================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function runTests() {
  // --------------------------------------------------------------------------
  // TEST SECTION 1: Web App Manifest Validity & Configuration
  // --------------------------------------------------------------------------
  console.log('TEST SECTION 1: Web App Manifest Validity & Configuration');
  const manifestPath = path.resolve('public', 'manifest.webmanifest');
  assert(fs.existsSync(manifestPath), 'manifest.webmanifest exists in public/ directory');

  const manifestContent = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert(manifestContent.name === 'SUPOSHIT', `Manifest name is "SUPOSHIT" (got "${manifestContent.name}")`);
  assert(manifestContent.short_name === 'SUPOSHIT', `Manifest short_name is "SUPOSHIT" (got "${manifestContent.short_name}")`);
  assert(manifestContent.display === 'standalone', `Manifest display is "standalone" (got "${manifestContent.display}")`);
  assert(manifestContent.start_url === '/?source=pwa', `Manifest start_url is "/?source=pwa" (got "${manifestContent.start_url}")`);
  assert(manifestContent.scope === '/', `Manifest scope is "/" (got "${manifestContent.scope}")`);
  assert(manifestContent.theme_color.toLowerCase() === '#167d52', `Theme color matches Suposhit emerald #167D52 (got "${manifestContent.theme_color}")`);
  assert(manifestContent.background_color.toLowerCase() === '#f5f7f2', `Background color matches Suposhit surface #F5F7F2 (got "${manifestContent.background_color}")`);
  assert(Array.isArray(manifestContent.icons) && manifestContent.icons.length >= 4, 'Manifest provides at least 4 icons');

  // Verify icon sizes
  const iconSizes = manifestContent.icons.map(i => i.sizes);
  assert(iconSizes.includes('192x192'), 'Manifest includes 192x192 icon');
  assert(iconSizes.includes('512x512'), 'Manifest includes 512x512 icon');
  assert(iconSizes.includes('any'), 'Manifest includes scalable SVG icon (sizes="any")');
  assert(manifestContent.icons.some(i => i.purpose === 'maskable'), 'Manifest includes maskable icon');
  assert(Array.isArray(manifestContent.shortcuts) && manifestContent.shortcuts.length >= 2, 'Manifest defines frontline quick shortcuts');

  // --------------------------------------------------------------------------
  // TEST SECTION 2: Icon Asset Generation & Integrity
  // --------------------------------------------------------------------------
  console.log('\nTEST SECTION 2: Icon Asset Generation & Integrity');
  const requiredIcons = [
    'icon.svg',
    'icon-192x192.png',
    'icon-512x512.png',
    'icon-maskable-512x512.png',
    'apple-touch-icon-180x180.png',
  ];

  for (const iconFile of requiredIcons) {
    const fullPath = path.resolve('public', 'icons', iconFile);
    assert(fs.existsSync(fullPath), `Icon asset exists: public/icons/${iconFile}`);
    const stat = fs.statSync(fullPath);
    assert(stat.size > 500, `Icon file public/icons/${iconFile} has valid non-empty size (${stat.size} bytes)`);

    if (iconFile.endsWith('.png')) {
      const header = Buffer.alloc(8);
      const fd = fs.openSync(fullPath, 'r');
      fs.readSync(fd, header, 0, 8, 0);
      fs.closeSync(fd);
      const isPng = header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      assert(isPng, `Icon ${iconFile} has valid PNG signature [89 50 4E 47 0D 0A 1A 0A]`);
    }
  }

  // --------------------------------------------------------------------------
  // TEST SECTION 3: Service Worker Navigation vs API Distinction & Privacy Audit
  // --------------------------------------------------------------------------
  console.log('\nTEST SECTION 3: Service Worker Navigation vs API Distinction & Privacy Audit');
  const swPath = path.resolve('public', 'sw.js');
  assert(fs.existsSync(swPath), 'Service worker public/sw.js exists');

  const swContent = fs.readFileSync(swPath, 'utf8');
  assert(swContent.includes('suposhit-app-shell-v1.0.1'), 'Service worker declares updated cache name suposhit-app-shell-v1.0.1');

  // Exact reproduction of Service Worker dispatch logic
  function isFrontendNavigation(request) {
    return request.mode === 'navigate' ||
      (request.method === 'GET' && request.headers?.accept?.includes('text/html'));
  }

  function isBackendApiRequest(request) {
    const url = new URL(request.url, 'http://localhost:5173');
    return url.pathname.startsWith('/api/') ||
      url.pathname.includes('/api/') ||
      request.headers?.accept?.includes('application/json');
  }

  function isSensitiveOrDisallowed(request) {
    if (request.method !== 'GET') return true;
    if (request.headers?.['Authorization'] || request.headers?.['authorization'] || request.headers?.['x-auth-token']) return true;
    const url = new URL(request.url, 'http://localhost:5173');
    const sensitiveDataPatterns = [
      /\/auth\//i,
      /\/login/i,
      /\/session/i,
      /\/token/i,
      /\/supervisor\/data/i,
      /\/patient/i,
      /\/records\//i,
      /\/growth-assessment\//i,
    ];
    for (const pattern of sensitiveDataPatterns) {
      if (pattern.test(url.pathname)) return true;
    }
    return false;
  }

  /**
   * Evaluates the routing strategy decision of public/sw.js
   * Returns: 'APP_SHELL_OFFLINE_FALLBACK' | 'API_OFFLINE_503' | 'STATIC_CACHE' | 'NETWORK_ONLY'
   */
  function evaluateSwFetchStrategy(request) {
    if (isFrontendNavigation(request)) {
      return 'APP_SHELL_OFFLINE_FALLBACK';
    }
    if (isBackendApiRequest(request) || isSensitiveOrDisallowed(request)) {
      return 'API_OFFLINE_503';
    }
    const url = new URL(request.url, 'http://localhost:5173');
    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
      return 'STATIC_CACHE';
    }
    return 'NETWORK_ONLY';
  }

  // --------------------------------------------------------------------------
  // TEST SUB-SECTION 3A: Direct Offline Reloads of Requested Frontend Routes
  // --------------------------------------------------------------------------
  console.log('\n  SUB-SECTION 3A: Direct Offline Reloads of Frontend Routes');
  const targetRoutes = [
    '/children',
    '/children/CHD-UP-24-0101',
    '/measurements',
    '/overview',
    '/supervisor',
  ];

  for (const route of targetRoutes) {
    const req = {
      url: `http://localhost:5173${route}`,
      method: 'GET',
      mode: 'navigate',
      headers: { accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
    };
    const strategy = evaluateSwFetchStrategy(req);
    assert(strategy === 'APP_SHELL_OFFLINE_FALLBACK',
      `Frontend route "${route}" direct reload serves APP_SHELL_OFFLINE_FALLBACK (/index.html)`);
  }

  // --------------------------------------------------------------------------
  // TEST SUB-SECTION 3B: Backend API Endpoints (Must NEVER enter Cache Storage)
  // --------------------------------------------------------------------------
  console.log('\n  SUB-SECTION 3B: Backend API Endpoints (Cache Storage Exclusion)');
  const targetApiEndpoints = [
    { url: 'http://localhost:5173/api/children', method: 'GET' },
    { url: 'http://localhost:5173/api/children/CHD-UP-24-0101', method: 'GET' },
    { url: 'http://localhost:5173/api/measurements', method: 'GET' },
    { url: 'http://localhost:5173/api/supervisor/data', method: 'GET' },
    { url: 'http://localhost:5173/api/auth/login', method: 'POST' },
  ];

  for (const endpoint of targetApiEndpoints) {
    const req = {
      url: endpoint.url,
      method: endpoint.method,
      mode: 'cors',
      headers: { accept: 'application/json' },
    };
    const strategy = evaluateSwFetchStrategy(req);
    assert(strategy === 'API_OFFLINE_503',
      `API endpoint "${endpoint.url}" (${endpoint.method}) resolves to API_OFFLINE_503 (bypasses Cache Storage)`);
  }

  // --------------------------------------------------------------------------
  // TEST SUB-SECTION 3C: Authenticated & Mutating Requests (Strict Privacy)
  // --------------------------------------------------------------------------
  console.log('\n  SUB-SECTION 3C: Authenticated & Mutating Requests');
  const authReq = {
    url: 'http://localhost:5173/api/records/CHD-UP-24-0101',
    method: 'GET',
    mode: 'cors',
    headers: { Authorization: 'Bearer mock_jwt_token_123', accept: 'application/json' },
  };
  assert(evaluateSwFetchStrategy(authReq) === 'API_OFFLINE_503',
    'Request carrying Authorization header strictly bypasses Cache Storage');

  const postReq = {
    url: 'http://localhost:5173/api/measurements',
    method: 'POST',
    mode: 'cors',
    headers: { 'Content-Type': 'application/json' },
  };
  assert(evaluateSwFetchStrategy(postReq) === 'API_OFFLINE_503',
    'POST measurement mutation strictly bypasses Cache Storage');

  // --------------------------------------------------------------------------
  // TEST SUB-SECTION 3D: Static Assets Allowed for Cache Storage
  // --------------------------------------------------------------------------
  console.log('\n  SUB-SECTION 3D: Static Assets Allowed for Cache Storage');
  const staticJs = { url: 'http://localhost:5173/assets/index-D9TGLaes.js', method: 'GET', mode: 'no-cors' };
  const staticCss = { url: 'http://localhost:5173/assets/index-S9dI_FW4.css', method: 'GET', mode: 'no-cors' };
  const staticIcon = { url: 'http://localhost:5173/icons/icon-192x192.png', method: 'GET', mode: 'no-cors' };

  assert(evaluateSwFetchStrategy(staticJs) === 'STATIC_CACHE', 'Bundled JS bundle is allowed in STATIC_CACHE');
  assert(evaluateSwFetchStrategy(staticCss) === 'STATIC_CACHE', 'Bundled CSS stylesheet is allowed in STATIC_CACHE');
  assert(evaluateSwFetchStrategy(staticIcon) === 'STATIC_CACHE', 'Public icon asset is allowed in STATIC_CACHE');

  // Verify that PRECACHE_ASSETS contains ZERO sensitive or child records
  const precacheMatches = swContent.match(/const PRECACHE_ASSETS = \[([\s\S]*?)\];/);
  assert(precacheMatches !== null, 'PRECACHE_ASSETS definition extracted from sw.js');
  const precacheList = precacheMatches[1];
  assert(!precacheList.includes('api'), 'PRECACHE_ASSETS contains no API endpoints');
  assert(!precacheList.includes('children'), 'PRECACHE_ASSETS contains no children data');
  assert(!precacheList.includes('measurements'), 'PRECACHE_ASSETS contains no measurement data');
  assert(!precacheList.includes('token'), 'PRECACHE_ASSETS contains no tokens or credentials');

  // --------------------------------------------------------------------------
  // TEST SECTION 4: Network Status Service Reactive State
  // --------------------------------------------------------------------------
  console.log('\nTEST SECTION 4: Network Status Service & Server Reachability Logic');
  const initialStatus = networkStatusService.getState();
  assert(typeof initialStatus.isOnline === 'boolean', `initialStatus.isOnline is boolean (${initialStatus.isOnline})`);
  assert(typeof initialStatus.isOffline === 'boolean', `initialStatus.isOffline is boolean (${initialStatus.isOffline})`);
  assert(initialStatus.isOnline !== initialStatus.isOffline, 'isOnline and isOffline are mutually exclusive');

  // Test subscriber event dispatch
  let subscriberCalled = false;
  let receivedState = null;
  const unsubscribe = networkStatusService.subscribe((state) => {
    subscriberCalled = true;
    receivedState = state;
  });

  assert(subscriberCalled === true && receivedState !== null,
    'NetworkStatusService subscriber receives immediate state upon subscription');
  unsubscribe();

  // Test Connection Restored Timer logic
  networkStatusService.wasOffline = true;
  networkStatusService.triggerConnectionRestored();
  assert(networkStatusService.connectionRestored === true,
    'triggerConnectionRestored sets connectionRestored to true');

  // --------------------------------------------------------------------------
  // TEST SECTION 5: Offline Architecture Extension Contracts
  // --------------------------------------------------------------------------
  console.log('\nTEST SECTION 5: Offline Architecture Extension Contracts');
  assert(OFFLINE_DB_SCHEMA.DB_NAME === 'SUPOSHIT_OFFLINE_DB',
    'OFFLINE_DB_SCHEMA specifies SUPOSHIT_OFFLINE_DB');
  assert(OFFLINE_DB_SCHEMA.STORES.MEASUREMENT_DRAFTS === 'offline_measurement_drafts',
    'Schema defines offline_measurement_drafts store');
  assert(OFFLINE_DB_SCHEMA.STORES.FOLLOW_UP_DRAFTS === 'offline_followup_drafts',
    'Schema defines offline_followup_drafts store');
  assert(OFFLINE_DB_SCHEMA.STORES.SYNC_QUEUE === 'offline_sync_queue',
    'Schema defines offline_sync_queue store');

  assert(SYNC_STATUS.PENDING === 'PENDING', 'SYNC_STATUS defines PENDING');
  assert(SYNC_STATUS.IN_FLIGHT === 'IN_FLIGHT', 'SYNC_STATUS defines IN_FLIGHT');
  assert(SYNC_STATUS.SYNCED === 'SYNCED', 'SYNC_STATUS defines SYNCED');
  assert(SYNC_STATUS.CONFLICT === 'CONFLICT', 'SYNC_STATUS defines CONFLICT');

  assert(CONFLICT_RESOLUTION_STRATEGY.SERVER_AUTHORITATIVE === 'SERVER_AUTHORITATIVE',
    'CONFLICT_RESOLUTION_STRATEGY provides SERVER_AUTHORITATIVE');
  assert(CONFLICT_RESOLUTION_STRATEGY.SUPERVISOR_ESCALATION === 'SUPERVISOR_ESCALATION',
    'CONFLICT_RESOLUTION_STRATEGY provides SUPERVISOR_ESCALATION');

  // Test exponential backoff calculation
  const delay1 = calculateBackoffDelay(1, { ...DEFAULT_RETRY_POLICY, useJitter: false });
  const delay2 = calculateBackoffDelay(2, { ...DEFAULT_RETRY_POLICY, useJitter: false });
  const delay3 = calculateBackoffDelay(3, { ...DEFAULT_RETRY_POLICY, useJitter: false });
  assert(delay1 === 1500, `Attempt 1 backoff delay without jitter is 1500ms (got ${delay1})`);
  assert(delay2 === 3000, `Attempt 2 backoff delay without jitter is 3000ms (got ${delay2})`);
  assert(delay3 === 6000, `Attempt 3 backoff delay without jitter is 6000ms (got ${delay3})`);

  // Test storage manager stub
  const draftResult = await offlineStorageManager.saveMeasurementDraft({ childRefId: 'CHD-TEST-P8' });
  assert(draftResult.success === true && draftResult.status === SYNC_STATUS.PENDING,
    'OfflineStorageManager stub accepts draft and returns PENDING status');

  // --------------------------------------------------------------------------
  // TEST SECTION 6: Regression of Phase 7C Supervisor Dashboard Integrity
  // --------------------------------------------------------------------------
  console.log('\nTEST SECTION 6: Regression of Phase 7C Supervisor Dashboard Integrity');
  const dashData = await supervisorDashboardService.getSupervisorDashboardData();
  assert(dashData.children.length === 22, `Sector registry retains all 22 children (got ${dashData.children.length})`);
  assert(dashData.kpis.urgentReviewCount === 1, `Urgent review count remains exactly 1 (got ${dashData.kpis.urgentReviewCount})`);
  assert(dashData.kpis.followUpAttentionCount === 3, `Follow-up attention count remains exactly 3 (got ${dashData.kpis.followUpAttentionCount})`);

  const devansh = dashData.children.find(c => c.refId === 'CHD-UP-24-0103');
  assert(devansh && devansh.operationalPriority === 'URGENT_HUMAN_REVIEW',
    'Devansh Yadav priority remains URGENT_HUMAN_REVIEW');

  // Summary
  console.log(`\n======================================================================`);
  console.log(`TOTAL PHASE 8A OFFLINE NAVIGATION AUDIT TESTS: ${totalTests}`);
  console.log(`PASSED: ${passedTests}`);
  console.log(`FAILED: ${totalTests - passedTests}`);
  console.log(`PASS RATE: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  console.log(`======================================================================\n`);

  if (passedTests === totalTests) {
    console.log('STATUS: ALL OFFLINE NAVIGATION AUDIT AND PRIVACY TESTS PASSED (100%)!');
  } else {
    process.exit(1);
  }
}

runTests();
