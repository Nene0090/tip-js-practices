import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function fakeServer() {
  let closed = false;
  return {
    get closed() {
      return closed;
    },
    close(callback) {
      closed = true;
      callback();
    },
  };
}

function fakePool() {
  let ended = false;
  return {
    get ended() {
      return ended;
    },
    async end() {
      ended = true;
    },
  };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const server = fakeServer();
  const pool = fakePool();
  const events = [];
  const logger = {
    info: (event) => events.push(event),
    error: (event) => events.push(event),
  };
  const shutdown = createShutdown({ server, pool, logger });
  await shutdown('SIGTERM');
  assert.equal(server.closed, true);
  assert.equal(pool.ended, true);
  assert.ok(events.includes('shutdown_started'));
  assert.ok(events.includes('shutdown_complete'));
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let closeCount = 0;
  let endCount = 0;
  const server = {
    close(cb) {
      closeCount += 1;
      cb();
    },
  };
  const pool = {
    async end() {
      endCount += 1;
    },
  };
  const shutdown = createShutdown({ server, pool, logger: null });
  const first = shutdown('SIGINT');
  const second = shutdown('SIGINT');
  assert.equal(first, second);
  await first;
  assert.equal(closeCount, 1);
  assert.equal(endCount, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = { close() {} };
  const pool = { async end() {} };
  const shutdown = createShutdown({ server, pool, timeoutMs: 20 });
  await assert.rejects(() => shutdown('SIGTERM'), /таймаут/i);
});
