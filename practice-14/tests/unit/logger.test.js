import assert from 'node:assert/strict';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

function collector() {
  const lines = [];
  return {
    lines,
    output: { write: (line) => lines.push(line) },
  };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const { lines, output } = collector();
  const logger = createLogger({ output, clock: () => Date.parse('2026-01-01T00:00:00.000Z') });
  logger.info('test_event', { foo: 'bar' });
  assert.equal(lines.length, 1);
  const record = JSON.parse(lines[0]);
  assert.equal(record.level, 'info');
  assert.equal(record.event, 'test_event');
  assert.equal(record.foo, 'bar');
  assert.equal(record.timestamp, '2026-01-01T00:00:00.000Z');
  assert.ok(lines[0].endsWith('\n'));
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const { lines, output } = collector();
  const logger = createLogger({ level: 'warn', output });
  logger.debug('debug_event');
  logger.info('info_event');
  logger.warn('warn_event');
  assert.equal(lines.length, 1);
  assert.equal(JSON.parse(lines[0]).event, 'warn_event');
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const { lines, output } = collector();
  const logger = createLogger({ output });
  logger.info('event', {
    password: 'secret',
    Authorization: 'Bearer x',
    cookie: 'a=b',
    connectionString: 'postgres://x',
    nested: { password: 'inner' },
  });
  const record = JSON.parse(lines[0]);
  assert.equal(record.password, '[REDACTED]');
  assert.equal(record.Authorization, '[REDACTED]');
  assert.equal(record.cookie, '[REDACTED]');
  assert.equal(record.connectionString, '[REDACTED]');
  assert.equal(record.nested.password, '[REDACTED]');
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', async () => {
  const { lines, output } = collector();
  const logger = createLogger({ output });
  let tick = 0;
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'req-1',
    clock: () => (tick += 1),
  });
  const headers = {};
  const listeners = {};
  const req = { method: 'GET', path: '/api/tasks', originalUrl: '/api/tasks?q=a' };
  const res = {
    set: (name, value) => {
      headers[name] = value;
    },
    on: (event, handler) => {
      listeners[event] = handler;
    },
    statusCode: 200,
  };
  let nextCalled = false;
  middleware(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(headers['X-Request-Id'], 'req-1');
  listeners.finish();
  const record = JSON.parse(lines[0]);
  assert.equal(record.requestId, 'req-1');
  assert.equal(record.method, 'GET');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 200);
  assert.equal(typeof record.durationMs, 'number');
});
