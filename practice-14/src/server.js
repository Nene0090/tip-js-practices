import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';
import { createPostgresStore } from './store.js';

let pool;
let server;

try {
  const config = readConfig();
  const logger = createLogger({ level: config.logLevel });

  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();

  server = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    logger,
    releaseVersion: config.releaseVersion,
  }).listen(config.port, config.host, () => {
    logger.info('server_started', {
      host: config.host,
      port: config.port,
      releaseVersion: config.releaseVersion,
      environment: config.environment,
    });
  });

  server.on('error', (error) => {
    logger.error('server_error', { message: error.message });
    process.exitCode = 1;
  });

  const shutdown = createShutdown({ server, pool, logger });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        });
    });
  }
} catch (error) {
  console.error(`API не запущен: ${error.message}`);
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
