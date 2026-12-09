import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { HttpError } from './errors.js';

const cookieName = 'hw01_demo_voter';
function signature(value, secret) {
  return createHmac('sha256', secret).update('cookie:' + value).digest('hex');
}

export function demoIdentity(config) {
  return (req, res, next) => {
    if (!config.demoIdentityEnabled) return next();
    const raw = (req.headers.cookie ?? '').split(';').map(part => part.trim())
      .find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    let id;
    if (raw) {
      const [candidate, mac, extra] = raw.split('.');
      if (!extra && /^[a-f0-9-]{36}$/.test(candidate) && /^[a-f0-9]{64}$/.test(mac ?? '')) {
        const expected = signature(candidate, config.demoIdentitySecret);
        if (timingSafeEqual(Buffer.from(mac, 'hex'), Buffer.from(expected, 'hex'))) id = candidate;
      }
    }
    // Establish identity on a GET before any write. A bad write cookie is never silently replaced.
    if (!id && req.method === 'GET') {
      id = randomUUID();
      res.cookie(cookieName, id + '.' + signature(id, config.demoIdentitySecret), {
        httpOnly: true, sameSite: 'strict', secure: config.nodeEnv === 'production',
        path: '/', maxAge: 7 * 24 * 60 * 60 * 1000
      });
    }
    if (id) {
      req.voterHash = createHmac('sha256', config.demoIdentitySecret).update('voter:' + id).digest('hex');
    }
    next();
  };
}

export function requireDemoVoter(config) {
  return (req, res, next) => {
    if (!config.demoIdentityEnabled) {
      throw new HttpError(503, 'No authentication configured; demo identity must be explicitly enabled for local use');
    }
    if (req.headers.origin && req.headers.origin !== config.clientOrigin) {
      throw new HttpError(403, 'Origin is not allowed');
    }
    if (!req.voterHash) throw new HttpError(401, 'Read GET /api/v2/reels first to establish a signed demo cookie');
    next();
  };
}
