const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/prisma');

async function start() {
  try {
    await prisma.$connect();
    const server = app.listen(env.port, () => {
      console.log(`EcoMile API running on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log('\nShutting down EcoMile API...');
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start EcoMile API:', err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

start();
