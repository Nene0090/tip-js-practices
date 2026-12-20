const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const SENSITIVE = ['password', 'authorization', 'cookie', 'connectionstring'];

function sanitize(value) {
  if (Array.isArray(value)) {
    return value.map(sanitize);
  }
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (SENSITIVE.includes(key.toLowerCase())) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = sanitize(item);
      }
    }
    return result;
  }
  return value;
}

function formatTimestamp(clock) {
  return new Date(clock()).toISOString();
}

export function createLogger({ level = 'info', output = process.stdout, clock = Date.now } = {}) {
  const threshold = LEVELS[level];
  if (threshold === undefined) {
    throw new Error(`Неизвестный уровень логов: ${level}`);
  }
  const write = (eventLevel, event, fields = {}) => {
    if (LEVELS[eventLevel] < threshold) {
      return;
    }
    const record = sanitize({
      timestamp: formatTimestamp(clock),
      level: eventLevel,
      event,
      ...fields,
    });
    output.write(`${JSON.stringify(record)}\n`);
  };
  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = () => crypto.randomUUID(),
  clock = () => performance.now(),
} = {}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const started = clock();
    res.set('X-Request-Id', requestId);
    res.on('finish', () => {
      const durationMs = Math.round((clock() - started) * 1000) / 1000;
      const path = req.path;
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs,
      });
    });
    next();
  };
}
