// КР2: проверочный скрипт для заданий 1, 3, 4 (Node.js 18+)
// Запуск:  node kr2_check.mjs 1      (задание 1, сервер не нужен)
//          node kr2_check.mjs 3      (нужен npm start в practice-05)
//          node kr2_check.mjs 4      (нужен npm start в practice-05)
// Если у вас API на другом порту: BASE_URL=http://localhost:3000 node kr2_check.mjs 3

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

/* ---------- Задание 1: проверка и нормализация названия ---------- */
export function validateTaskDraft(draft, tasks) {
  const errors = {};

  const title = typeof draft.title === 'string' ? draft.title.trim() : '';
  if (title.length < 1 || title.length > 100) {
    errors.title = 'Название должно быть строкой от 1 до 100 символов';
  }
  // ...проверки id, priority и т.д. из ПР4 (здесь не нужны)

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { id: draft.id, title, priority: draft.priority } };
}

/* ---------- Задания 3-4: HTTP-клиент ---------- */
class ApiError extends Error {
  constructor(kind, status, message) {
    super(message);
    this.kind = kind;      // 'http' | 'network'
    this.status = status;  // HTTP-код или null
  }
}

async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch (err) {
    throw new ApiError('network', null, 'Сервер недоступен');
  }
  if (!response.ok) {                                   // fetch НЕ бросает ошибку на 404/500
    throw new ApiError('http', response.status, `HTTP ${response.status}`);
  }
  return response.json();
}

export function getTasks(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  return requestJson('/api/tasks' + (query ? `?${query}` : ''));
}

export function getTaskById(id) {
  return requestJson(`/api/tasks/${encodeURIComponent(id)}`);
}

/* ---------- Запуск проверок ---------- */
const step = process.argv[2];

if (step === '1') {
  const base = { id: '20', priority: 'high' };
  console.log('title "  Изучить localStorage  ":',
    JSON.stringify(validateTaskDraft({ ...base, title: '  Изучить localStorage  ' }, []), null, 2));
  console.log('title "   ":',
    JSON.stringify(validateTaskDraft({ ...base, title: '   ' }, []), null, 2));
}

if (step === '3') {
  const result = await getTasks({ completed: false, priority: 'high' });
  console.log('ids:', result.data.map((t) => t.id));   // ожидается [4, 13, 34]
  console.log('meta.total:', result.meta.total);       // ожидается 3
}

if (step === '4') {
  try {
    await getTaskById(999);
    console.log('Ошибки не было (неожиданно)');
  } catch (err) {
    console.log('kind:', err.kind, '| status:', err.status); // http | 404
  }
}
