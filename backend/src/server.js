const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/database');

const startServer = async () => {
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`[SUPOSHIT API] Server running in ${env.nodeEnv} mode on port ${env.port}`);
  });

  process.on('unhandledRejection', (err) => {
    console.error(`[Unhandled Rejection] ${err.message}`);
    server.close(() => process.exit(1));
  });
};

startServer();
