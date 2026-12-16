import express from 'express';
import { ApiError } from './errors.js';

export const jsonBody = [
  express.json({ limit: '16kb', strict: false }),
  (error, req, res, next) => {
    if (!error) return next();
    throw new ApiError(400, 'INVALID_JSON', 'Некорректный JSON.');
  },
];