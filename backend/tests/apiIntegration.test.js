const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Centre = require('../src/models/Centre');
const { ROLES } = require('../src/constants/roles');

let mongoServer;
let authToken;
let testCentreId;
let createdChildDbId;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Seed a test Anganwadi Centre
  const centre = await Centre.create({
    name: 'Mayurbhanj Anganwadi Centre 01',
    code: 'AWC-MB-001',
    district: 'Mayurbhanj',
    block: 'Baripada',
    village: 'Pundal'
  });
  testCentreId = centre._id.toString();
});

test.after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test('1. Health Check Endpoint', async () => {
  const res = await request(app).get('/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'healthy');
});

test('2. User Registration & JWT Authentication', async () => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Puspanjali Jena',
      email: 'puspa.aww@odisha.gov.in',
      password: 'SecurePassword123!',
      role: ROLES.CENTRE_WORKER,
      assignedCentre: testCentreId,
      phone: '9876543210'
    });

  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.success, true);
  assert.ok(res.body.data.tokens.accessToken);

  authToken = res.body.data.tokens.accessToken;
});

test('3. Register a Child Profile', async () => {
  const res = await request(app)
    .post('/api/v1/children')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      childId: 'OD-MB-2026-0042',
      firstName: 'Soumya',
      lastName: 'Das',
      gender: 'male',
      dateOfBirth: '2024-11-01', // Approx 24 months old
      guardianName: 'Ramesh Das',
      guardianPhone: '9437000000',
      address: 'Baripada Ward 4'
    });

  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.success, true);
  assert.strictEqual(res.body.data.firstName, 'Soumya');
  createdChildDbId = res.body.data._id;
});

test('4. Submit Child Measurement & Trigger WHO Growth Assessment Engine', async () => {
  const res = await request(app)
    .post(`/api/v1/children/${createdChildDbId}/measurements`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      heightCm: 87.0, // Normal height for ~24m boy
      weightKg: 12.1, // Normal weight for ~24m boy
      muacMm: 145,
      measurementMethod: 'standing',
      clientUuid: 'offline-uuid-test-001'
    });

  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.success, true);

  // Verify WHO calculations
  const assessment = res.body.data.assessment;
  assert.ok(assessment);
  assert.strictEqual(assessment.wazClassification, 'NORMAL');
  assert.strictEqual(assessment.hazClassification, 'NORMAL');
  assert.strictEqual(assessment.overallStatus, 'NORMAL');
});

test('5. Detect Quality Flags on Suspicious Measurement (Height Shrinkage)', async () => {
  const res = await request(app)
    .post(`/api/v1/children/${createdChildDbId}/measurements`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      heightCm: 79.0, // Shrunk from 87.0 -> biological red flag
      weightKg: 12.0,
      clientUuid: 'offline-uuid-test-002'
    });

  assert.strictEqual(res.status, 201);
  const flags = res.body.data.flags;
  assert.ok(flags.length > 0);
  assert.strictEqual(flags[0].flagType, 'HEIGHT_SHRINKAGE');
  assert.strictEqual(flags[0].severity, 'HIGH');
});

test('6. Record Anemia Screening & Referral Workflow', async () => {
  // 6a. Record severe anemia screening
  const anemiaRes = await request(app)
    .post(`/api/v1/children/${createdChildDbId}/anemia-screenings`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      hemoglobinLevel: 6.8, // severe anemia (<7.0)
      clinicalSymptoms: ['PALLOR_PALMS', 'FATIGUE'],
      ifaSyrupPrescribed: true,
      notes: 'Advised immediate clinical evaluation at CHC'
    });

  assert.strictEqual(anemiaRes.status, 201);
  assert.strictEqual(anemiaRes.body.data.anemiaStatus, 'severe');

  // 6b. Create NRC / CHC Referral
  const referralRes = await request(app)
    .post(`/api/v1/children/${createdChildDbId}/referrals`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      referredToFacility: 'CHC Baripada Hospital',
      reason: 'SEVERE_ANEMIA',
      priority: 'URGENT'
    });

  assert.strictEqual(referralRes.status, 201);
  assert.strictEqual(referralRes.body.data.status, 'pending');
});

test('7. Analytics Dashboard API', async () => {
  const res = await request(app)
    .get('/api/v1/analytics/dashboard')
    .set('Authorization', `Bearer ${authToken}`);

  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.success, true);
  assert.strictEqual(res.body.data.totalChildrenRegistered, 1);
  assert.strictEqual(res.body.data.activeReferrals, 1);
});
