import express, { Router } from 'express';
import { ApiError, notImplemented } from './errors.js';
import { parsePositiveId, parseFilters, validateTaskDraft } from './validation.js';

const ALLOW = 'GET, HEAD, OPTIONS';

export function createRouter(store) {
  const router = Router({ caseSensitive: true });

  router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));

  router.get('/categories', (req, res) => {
    const data = store.listCategories();
    res.json({ data, meta: { total: data.length } });
  });

  router.get('/tasks', (req, res) => {
    const url = new URL(req.originalUrl, 'http://localhost');
    const filters = parseFilters(url.searchParams);
    const data = store.listTasks(filters);
    res.json({ data, meta: { total: data.length, filters } });
  });

  router.post('/tasks', express.json(), (req, res) => {
    const errors = validateTaskDraft(req.body);
    if (errors.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Данные задачи некорректны.', { errors });
    }
    if (typeof store.createTask !== 'function') notImplemented('store.createTask');
    const { title, completed = false, priority = 'medium' } = req.body;
    const task = store.createTask({ ...req.body, title: title.trim(), completed, priority });
    res.status(201).json({ data: task });
  });

  router.get('/tasks/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (id === null) {
      throw new ApiError(400, 'INVALID_ID', 'Некорректный идентификатор задачи.');
    }
    const task = store.getTask(id);
    if (task === null) {
      throw new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });
    }
    res.json({ data: task });
  });

  for (const path of ['/health', '/categories', '/tasks', '/tasks/:id']) {
    router.all(path, (req, res, next) => {
      res.set('Allow', ALLOW);
      next(new ApiError(405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается.'));
    });
  }

  return router;
}