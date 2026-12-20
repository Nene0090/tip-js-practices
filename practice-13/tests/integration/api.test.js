import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withApi(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

function json(value, method = 'POST') {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  };
}

test('health подтверждает БД и не раскрывает Express', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const { response, body } = await request(origin, '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });
});

test('GET списка применяет четыре фильтра', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const answer = await request(
      origin,
      '/api/tasks?completed=false&priority=high&categoryId=2&q=%D0%BC%D0%BE%D0%B4%D0%B5%D0%BB%D1%8C',
    );
    assert.equal(answer.response.status, 200);
    assert.deepEqual(
      answer.body.data.map((task) => task.id),
      [4],
    );
    assert.equal(answer.body.meta.total, 1);
  });
});

test('GET по id различает неверный, отсутствующий и существующий id', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal((await request(origin, '/api/tasks/0')).response.status, 400);
    assert.equal((await request(origin, '/api/tasks/999')).response.status, 404);
    const found = await request(origin, '/api/tasks/4');
    assert.equal(found.response.status, 200);
    assert.equal(found.body.data.title, 'Подготовить модель задач');
  });
});

test('POST → PATCH → DELETE сохраняет контракт', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const created = await request(
      origin,
      '/api/tasks',
      json({ title: '  Проверить тесты  ', priority: 'high', categoryId: 2 }),
    );
    assert.equal(created.response.status, 201);
    assert.equal(created.body.data.title, 'Проверить тесты');
    assert.equal(created.response.headers.get('location'), `/api/tasks/${created.body.data.id}`);

    const updated = await request(
      origin,
      `/api/tasks/${created.body.data.id}`,
      json({ completed: true }, 'PATCH'),
    );
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.completed, true);
    assert.equal(updated.body.data.title, 'Проверить тесты');

    const deleted = await request(origin, `/api/tasks/${created.body.data.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleted.response.status, 204);
    assert.equal(deleted.body, null);
  });
});

test('debug reset доступен только при явном включении', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    assert.equal(
      (await request(origin, '/api/debug/reset', { method: 'POST' })).response.status,
      404,
    );
  });
  await withApi({ store: createFakeStore(), enableDebugReset: true }, async (origin) => {
    const answer = await request(origin, '/api/debug/reset', { method: 'POST' });
    assert.equal(answer.response.status, 200);
    assert.deepEqual(answer.body, { data: { reset: true, total: 3 } });
  });
});

test('POST отклоняет неверный media type, пустой и сломанный JSON', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const wrongType = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{"title":"X"}',
    });
    assert.equal(wrongType.response.status, 415);
    assert.equal(wrongType.body.error.code, 'UNSUPPORTED_MEDIA_TYPE');

    const empty = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '',
    });
    assert.equal(empty.response.status, 400);
    assert.equal(empty.body.error.code, 'INVALID_JSON');

    const broken = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":',
    });
    assert.equal(broken.response.status, 400);
    assert.equal(broken.body.error.code, 'INVALID_JSON');
  });
});

test('валидация отклоняет неизвестное поле и несуществующую категорию без изменения данных', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const before = await request(origin, '/api/tasks');
    const unknown = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 1, extra: 1 }),
    );
    assert.equal(unknown.response.status, 400);
    assert.equal(unknown.body.error.code, 'VALIDATION_ERROR');

    const missing = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 999 }),
    );
    assert.equal(missing.response.status, 400);
    assert.equal(missing.body.error.code, 'VALIDATION_ERROR');

    const after = await request(origin, '/api/tasks');
    assert.deepEqual(
      after.body.data.map((task) => task.id),
      before.body.data.map((task) => task.id),
    );
  });
});

test('405 содержит Allow, а OPTIONS возвращает CORS-заголовки', async () => {
  await withApi({ store: createFakeStore() }, async (origin) => {
    const methodNotAllowed = await request(origin, '/api/tasks', { method: 'PUT' });
    assert.equal(methodNotAllowed.response.status, 405);
    assert.equal(methodNotAllowed.body.error.code, 'METHOD_NOT_ALLOWED');
    assert.equal(methodNotAllowed.response.headers.get('allow'), 'GET, HEAD, POST, OPTIONS');

    const preflight = await request(origin, '/api/tasks', { method: 'OPTIONS' });
    assert.equal(preflight.response.status, 204);
    assert.equal(preflight.response.headers.get('access-control-allow-origin'), '*');
    assert.equal(
      preflight.response.headers.get('access-control-allow-methods'),
      'GET, HEAD, POST, PATCH, DELETE, OPTIONS',
    );
  });
});

test('SQLSTATE внешнего ключа и соединения переводятся в безопасные ошибки API', async () => {
  const fkStore = createFakeStore();
  fkStore.createTask = async () => {
    throw Object.assign(new Error('database detail'), { code: '23503' });
  };
  await withApi({ store: fkStore }, async (origin) => {
    const answer = await request(
      origin,
      '/api/tasks',
      json({ title: 'X', priority: 'low', categoryId: 1 }),
    );
    assert.equal(answer.response.status, 400);
    assert.equal(answer.body.error.code, 'VALIDATION_ERROR');
    assert.ok(!JSON.stringify(answer.body).includes('database detail'));
    assert.ok(!JSON.stringify(answer.body).includes('23503'));
  });

  const netStore = createFakeStore();
  netStore.listTasks = async () => {
    throw Object.assign(new Error('connection lost'), { code: '08006' });
  };
  await withApi({ store: netStore }, async (origin) => {
    const answer = await request(origin, '/api/tasks');
    assert.equal(answer.response.status, 503);
    assert.equal(answer.body.error.code, 'DATABASE_UNAVAILABLE');
    assert.ok(!JSON.stringify(answer.body).includes('08006'));
  });
});

test('гонка удаления между requireTask и PATCH возвращает 404', async () => {
  const store = createFakeStore();
  const original = store.updateTask;
  let first = true;
  store.updateTask = async (id, changes) => {
    if (first) {
      first = false;
      return null;
    }
    return original(id, changes);
  };
  await withApi({ store }, async (origin) => {
    const answer = await request(origin, '/api/tasks/4', json({ completed: true }, 'PATCH'));
    assert.equal(answer.response.status, 404);
    assert.equal(answer.body.error.code, 'TASK_NOT_FOUND');
  });
});
