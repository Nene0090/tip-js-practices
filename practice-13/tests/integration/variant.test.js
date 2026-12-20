import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { startServer } from '../support/http.js';

test('вариант 6: сломанный JSON не принимается как объект и не даёт 500/HTML', async () => {
  const running = await startServer(createApp({ store: createFakeStore() }));
  try {
    const response = await fetch(`${running.origin}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":',
    });
    const text = await response.text();
    const body = JSON.parse(text);
    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'INVALID_JSON');
    assert.match(response.headers.get('content-type'), /application\/json/);
  } finally {
    await running.close();
  }
});
