import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';

const sessions = new Map();
const attempts = new Map();
const digest = value => createHash('sha256').update(value).digest();

setInterval(() => {
  for (const store of [sessions, attempts]) {
    for (const [key, entry] of store) {
      if (entry.until <= Date.now()) store.delete(key);
    }
  }
}, 60000).unref();

export function verifyAccessCode(req, res) {
  const code = req.body?.accessCode;
  const secret = process.env.ACCESS_CODE;
  if (!secret) return res.status(503).json({ message: 'Access code is not configured.' });
  let entry = attempts.get(req.ip);
  if (!entry || entry.until <= Date.now()) {
    entry = { count: 0, until: Date.now() + 300000 };
    attempts.set(req.ip, entry);
  }
  if (entry.count >= 8) return res.status(429).json({ message: 'Too many attempts. Try again in five minutes.' });
  if (typeof code !== 'string' || !timingSafeEqual(digest(code), digest(secret))) {
    entry.count++;
    return res.status(401).json({ message: 'Incorrect security code.' });
  }
  attempts.delete(req.ip);
  const token = randomBytes(32).toString('hex');
  const until = Date.now() + 3600000;
  sessions.set(token, { until });
  res.set('Cache-Control', 'no-store').json({ success: true, token, until });
}

export function requireSession(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!(sessions.get(token)?.until > Date.now())) {
    return res.status(401).json({ message: 'Sign in again to continue.' });
  }
  req.sessionToken = token;
  next();
}

export function logout(req, res) {
  sessions.delete(req.sessionToken);
  res.sendStatus(204);
}
