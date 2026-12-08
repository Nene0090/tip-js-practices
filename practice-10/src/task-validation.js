import { ApiError } from './errors.js';

const ALLOWED_FIELDS = new Set(['title', 'priority', 'categoryId', 'completed']);
const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high']);

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const errors = Object.create(null);

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Тело запроса должно быть JSON-объектом.', { body: 'Ожидается объект.' });
  }

  const keys = Object.keys(value);

  for (const key of keys) {
    if (!ALLOWED_FIELDS.has(key)) {
      errors[key] = 'Неизвестное поле.';
    }
  }

  if (Object.hasOwn(value, 'id')) {
    errors.id = 'Поле id назначается сервером и не может быть изменено.';
  }

  if (partial) {
    if (keys.filter(k => ALLOWED_FIELDS.has(k)).length === 0) {
      errors.body = 'Необходимо передать хотя бы одно поле.';
    }
  } else {
    if (!Object.hasOwn(value, 'title')) errors.title = 'Название обязательно.';
    if (!Object.hasOwn(value, 'priority')) errors.priority = 'Приоритет обязателен.';
    if (!Object.hasOwn(value, 'categoryId')) errors.categoryId = 'Категория обязательна.';
  }

  const normalized = {};

  if (Object.hasOwn(value, 'title')) {
    if (typeof value.title !== 'string') {
      errors.title = 'Название должно быть строкой.';
    } else {
      const trimmed = value.title.trim();
      if (trimmed.length === 0) {
        errors.title = 'Название не может быть пустым.';
      } else if (trimmed.length > 100) {
        errors.title = 'Название не должно превышать 100 символов.';
      } else {
        normalized.title = trimmed;
      }
    }
  }

  if (Object.hasOwn(value, 'priority')) {
    if (!ALLOWED_PRIORITIES.has(value.priority)) {
      errors.priority = 'Приоритет должен быть low, medium или high.';
    } else {
      normalized.priority = value.priority;
    }
  }

  if (Object.hasOwn(value, 'categoryId')) {
    if (typeof value.categoryId !== 'number' || !Number.isSafeInteger(value.categoryId) || value.categoryId <= 0) {
      errors.categoryId = 'Категория должна быть положительным целым числом.';
    } else if (!categoryIds.has(value.categoryId)) {
      errors.categoryId = 'Неизвестная категория.';
    } else {
      normalized.categoryId = value.categoryId;
    }
  }

  if (Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') {
      errors.completed = 'Статус должен быть true или false.';
    } else {
      normalized.completed = value.completed;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные не прошли проверку.', errors);
  }

  return normalized;
}