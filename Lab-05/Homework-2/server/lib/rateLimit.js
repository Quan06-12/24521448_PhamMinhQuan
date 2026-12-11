// Fixed-window limiter (in memory, per IP). Slide 31: read tools run autonomously within 100 req/min.
export function rateLimit({ limit = 100, windowMs = 60_000 } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }

  return (req, res, next) => {
    const now = Date.now();
    const entry = hits.get(req.ip);
    if (!entry || now >= entry.resetAt) {
      hits.set(req.ip, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > limit) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Rate limit exceeded (100 requests per minute)' });
    }
    next();
  };
}