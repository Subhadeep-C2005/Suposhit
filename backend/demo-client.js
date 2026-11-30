// demo-client.js
// Runs full live API calls against http://localhost:5000
const BASE_URL = 'http://localhost:5000';

async function runDemo() {
  console.log('Testing connection to http://localhost:5000...');

  // 1. Health check
  const healthRes = await fetch(`${BASE_URL}/health`);
  const health = await healthRes.json();
  console.log('1. Health Check:', health);

  // 2. Register a Centre Worker
  const registerRes = await fetch(`${BASE_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Puspanjali Jena',
      email: `puspa.${Date.now()}@odisha.gov.in`,
      password: 'SecurePass123!',
      role: 'centre_worker',
      phone: '9876543210'
    })
  });
  const registerData = await registerRes.json();
  console.log('2. User Registered:', registerData.success ? 'SUCCESS' : registerData);

  const token = registerData.data?.tokens?.accessToken;
  if (!token) return;

  // 3. Register a Child
  const childRes = await fetch(`${BASE_URL}/api/v1/children`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      childId: `OD-MB-2026-${Math.floor(Math.random() * 9000 + 1000)}`,
      firstName: 'Soumya',
      lastName: 'Das',
      gender: 'male',
      dateOfBirth: '2024-11-01',
      guardianName: 'Ramesh Das',
      guardianPhone: '9437000000',
      address: 'Baripada Ward 4'
    })
  });
  const childData = await childRes.json();
  console.log('3. Child Registered:', childData.success ? `SUCCESS (ID: ${childData.data._id})` : childData);

  const childId = childData.data?._id;
  if (!childId) return;

  // 4. Submit Measurement & calculate WHO Z-Scores
  const measurementRes = await fetch(`${BASE_URL}/api/v1/children/${childId}/measurements`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      heightCm: 87.0,
      weightKg: 12.1,
      muacMm: 145,
      measurementMethod: 'standing',
      clientUuid: `offline-${Date.now()}`
    })
  });
  const measurementData = await measurementRes.json();
  console.log('4. Measurement & WHO Assessment:', {
    success: measurementData.success,
    overallStatus: measurementData.data?.assessment?.overallStatus,
    wazClassification: measurementData.data?.assessment?.wazClassification,
    hazClassification: measurementData.data?.assessment?.hazClassification
  });

  // 5. Dashboard Metrics
  const dashRes = await fetch(`${BASE_URL}/api/v1/analytics/dashboard`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const dashData = await dashRes.json();
  console.log('5. Dashboard Analytics:', dashData.data);
  console.log('\nAll API tests completed successfully!');
}

runDemo().catch(console.error);
