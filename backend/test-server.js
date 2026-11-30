// test-server.js
// Runs the SUPOSHIT backend with an automatic in-memory MongoDB database
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('./src/app');
const env = require('./src/config/env');
const Centre = require('./src/models/Centre');

async function start() {
  console.log('----------------------------------------------------');
  console.log('[SUPOSHIT] Starting embedded in-memory MongoDB...');
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  
  await mongoose.connect(uri);
  console.log('[SUPOSHIT] In-memory MongoDB connected successfully!');

  // Seed default demonstration centre
  const defaultCentre = await Centre.create({
    name: 'Mayurbhanj Anganwadi Centre 01',
    code: 'AWC-MB-001',
    district: 'Mayurbhanj',
    block: 'Baripada',
    village: 'Pundal'
  });
  console.log(`[SUPOSHIT] Seeded Default Centre ID: ${defaultCentre._id}`);

  const port = env.port || 5000;
  app.listen(port, () => {
    console.log(`[SUPOSHIT API] Server listening on http://localhost:${port}`);
    console.log('----------------------------------------------------');
    console.log('Ready to receive requests! Press Ctrl+C to stop.');
  });
}

start().catch((err) => {
  console.error('[Error starting test server]:', err);
});
