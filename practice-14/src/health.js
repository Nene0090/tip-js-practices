import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion }) {
  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    try {
      await store.ping();
      res.status(200).json({ status: 'ready', version: releaseVersion });
    } catch {
      res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  return router;
}
