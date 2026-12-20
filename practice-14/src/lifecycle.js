export function createShutdown({ server, pool, logger, timeoutMs = 10000 }) {
  let promise = null;

  function run(signal) {
    return new Promise((resolve, reject) => {
      let finished = false;
      const timer = setTimeout(() => {
        if (finished) {
          return;
        }
        finished = true;
        reject(new Error('Превышен таймаут завершения.'));
      }, timeoutMs);

      if (typeof timer.unref === 'function') {
        timer.unref();
      }

      const closeServer = () =>
        new Promise((resolveClose) => {
          if (!server || typeof server.close !== 'function') {
            resolveClose();
            return;
          }
          server.close(() => resolveClose());
        });

      const closePool = async () => {
        if (pool && typeof pool.end === 'function') {
          await pool.end();
        }
      };

      closeServer()
        .then(closePool)
        .then(() => {
          if (finished) {
            return;
          }
          finished = true;
          clearTimeout(timer);
          if (logger && typeof logger.info === 'function') {
            logger.info('shutdown_complete', { signal });
          }
          resolve();
        })
        .catch((error) => {
          if (finished) {
            return;
          }
          finished = true;
          clearTimeout(timer);
          if (logger && typeof logger.error === 'function') {
            logger.error('shutdown_failed', { signal, error: error.message });
          }
          reject(error);
        });
    });
  }

  return function shutdown(signal) {
    if (promise) {
      return promise;
    }
    if (logger && typeof logger.info === 'function') {
      logger.info('shutdown_started', { signal });
    }
    promise = run(signal);
    return promise;
  };
}
