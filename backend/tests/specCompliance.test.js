const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Centre = require('../src/models/Centre');
const { ROLES } = require('../src/constants/roles');

let mongoServer;
let adminToken;
let workerToken;
let centreId;
let childId;
let measurementId;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Seed Centre
  const centre = await Centre.create({
    name: 'Baripada Main Anganwadi',
    code: 'AWC-BRP-01',
    district: 'Mayurbhanj',
    block: 'Baripada',
    village: 'Baripada Sadar'
  });
  centreId = centre._id.toString();
});

test.after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('1. Auth Lifecycle: Register Super Admin & Worker, Login, Refresh, Me', async () => {
  // Super admin registration
  const adminRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Super Admin',
      email: 'admin@suposhit.odisha.gov.in',
      password: 'AdminPassword123!',
      role: ROLES.SUPER_ADMIN
    });
  assert.strictEqual(adminRes.status, 201);
  adminToken = adminRes.body.data.tokens.accessToken;

  // Worker registration
  const workerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Santilata Behera',
      email: 'santi.aww@odisha.gov.in',
      password: 'WorkerPassword123!',
      role: ROLES.CENTRE_WORKER,
      assignedCentre: centreId
    });
  assert.strictEqual(workerRes.status, 201);
  workerToken = workerRes.body.data.tokens.accessToken;
  const refreshToken = workerRes.body.data.tokens.refreshToken;

  // Test Refresh Token
  const refreshRes = await request(app)
    .post('/api/v1/auth/refresh')
    .send({ refreshToken });
  assert.strictEqual(refreshRes.status, 200);
  assert.ok(refreshRes.body.data.accessToken);

  // Test /auth/me
  const meRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${workerToken}`);
  assert.strictEqual(meRes.status, 200);
  assert.strictEqual(meRes.body.data.email, 'santi.aww@odisha.gov.in');
});

test('2. Users & Centres APIs (Section 6.2)', async () => {
  // List centres
  const centresRes = await request(app)
    .get('/api/v1/centres')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.strictEqual(centresRes.status, 200);
  assert.strictEqual(centresRes.body.count, 1);

  // Update centre details
  const updateCentreRes = await request(app)
    .patch(`/api/v1/centres/${centreId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ contactNumber: '06792-255555' });
  assert.strictEqual(updateCentreRes.status, 200);
  assert.strictEqual(updateCentreRes.body.data.contactNumber, '06792-255555');

  // List users
  const usersRes = await request(app)
    .get('/api/v1/users')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.strictEqual(usersRes.status, 200);
  assert.strictEqual(usersRes.body.count, 2);
});

test('3. Child Lifecycle & History (Section 6.3)', async () => {
  // Register Child
  const childRes = await request(app)
    .post('/api/v1/children')
    .set('Authorization', `Bearer ${workerToken}`)
    .send({
      childId: 'OD-BRP-2026-0001',
      firstName: 'Lipsa',
      lastName: 'Mohanta',
      gender: 'female',
      dateOfBirth: '2024-06-01', // 30 months old
      guardianName: 'Subash Mohanta',
      guardianPhone: '9437111222',
      address: 'Ward 2, Baripada'
    });
  assert.strictEqual(childRes.status, 201);
  childId = childRes.body.data._id;

  // Update child profile
  const patchRes = await request(app)
    .patch(`/api/v1/children/${childId}`)
    .set('Authorization', `Bearer ${workerToken}`)
    .send({ address: 'Ward 3, Baripada New Colony' });
  assert.strictEqual(patchRes.status, 200);
  assert.strictEqual(patchRes.body.data.address, 'Ward 3, Baripada New Colony');

  // Retrieve complete history
  const historyRes = await request(app)
    .get(`/api/v1/children/${childId}/history`)
    .set('Authorization', `Bearer ${workerToken}`);
  assert.strictEqual(historyRes.status, 200);
  assert.ok(historyRes.body.data.child);
});

test('4. Measurements, Growth Assessments & Predictions (Section 6.4)', async () => {
  // 4a. Record Measurement
  const mRes = await request(app)
    .post(`/api/v1/children/${childId}/measurements`)
    .set('Authorization', `Bearer ${workerToken}`)
    .send({
      heightCm: 90.5,
      weightKg: 12.8,
      muacMm: 140,
      clientUuid: 'sync-uuid-001'
    });
  assert.strictEqual(mRes.status, 201);
  measurementId = mRes.body.data.measurement._id;

  // 4b. Retrieve single measurement
  const getMRes = await request(app)
    .get(`/api/v1/measurements/${measurementId}`)
    .set('Authorization', `Bearer ${workerToken}`);
  assert.strictEqual(getMRes.status, 200);
  assert.strictEqual(getMRes.body.data._id, measurementId);

  // 4c. Growth predictions
  const predRes = await request(app)
    .get(`/api/v1/children/${childId}/growth-predictions`)
    .set('Authorization', `Bearer ${workerToken}`);
  assert.strictEqual(predRes.status, 200);
});

test('5. Follow-ups, Notifications & Centre Analytics (Sections 6.6 & 6.7)', async () => {
  // 5a. Schedule follow-up
  const followRes = await request(app)
    .post(`/api/v1/children/${childId}/followups`)
    .set('Authorization', `Bearer ${workerToken}`)
    .send({
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      type: 'HOME_VISIT',
      notes: 'Check dietary compliance'
    });
  assert.strictEqual(followRes.status, 201);
  const followId = followRes.body.data._id;

  // Complete follow-up
  const patchFollowRes = await request(app)
    .patch(`/api/v1/followups/${followId}`)
    .set('Authorization', `Bearer ${workerToken}`)
    .send({ status: 'completed', actionTaken: 'Visited home, mother provided supplementary nutrition.' });
  assert.strictEqual(patchFollowRes.status, 200);

  // 5b. Notifications
  const notifRes = await request(app)
    .get('/api/v1/notifications')
    .set('Authorization', `Bearer ${workerToken}`);
  assert.strictEqual(notifRes.status, 200);

  // 5c. Centre Analytics
  const centreAnalyticsRes = await request(app)
    .get(`/api/v1/analytics/centres/${centreId}`)
    .set('Authorization', `Bearer ${adminToken}`);
  assert.strictEqual(centreAnalyticsRes.status, 200);
  assert.strictEqual(centreAnalyticsRes.body.data.totalChildren, 1);
});
