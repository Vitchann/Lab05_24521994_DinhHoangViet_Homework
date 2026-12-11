import { createHmac, randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { HttpError } from './http-error.js';

const cookieName = 'hw02_demo_identity';

function sign(identityId) {
  return createHmac('sha256', env.demoIdentitySecret).update(identityId).digest('hex');
}

function parseIdentity(request) {
  const pair = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  if (!pair) return null;
  let value;
  try {
    value = decodeURIComponent(pair.slice(cookieName.length + 1));
  } catch {
    return null;
  }
  const [identityId, signature, extra] = value.split('.');
  if (!identityId || !signature || extra !== undefined) return null;
  const expected = sign(identityId);
  const receivedBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (receivedBuffer.length !== expectedBuffer.length || !timingSafeEqual(receivedBuffer, expectedBuffer)) return null;
  return identityId;
}

function ensureDemoEnabled() {
  if (env.nodeEnv === 'production') throw new HttpError(503, 'DEMO_IDENTITY_DISABLED', 'Demo identity is disabled in production.');
  if (env.demoIdentitySecret.length < 32 || env.demoIdentitySecret.startsWith('replace_')) {
    throw new HttpError(503, 'DEMO_IDENTITY_CONFIG_REQUIRED', 'Configure a random DEMO_IDENTITY_SECRET with at least 32 characters.');
  }
}

export function createDemoSession(request, response, next) {
  try {
    ensureDemoEnabled();
    const identityId = parseIdentity(request) || randomUUID();
    const value = `${identityId}.${sign(identityId)}`;
    const attributes = [
      `${cookieName}=${encodeURIComponent(value)}`,
      'Path=/api',
      'HttpOnly',
      'SameSite=Strict',
      'Max-Age=86400',
    ];
    if (env.nodeEnv === 'production') attributes.push('Secure');
    response.append('Set-Cookie', attributes.join('; '));
    response.json({
      mode: 'demo',
      warning: 'This server-issued demo session is not real authentication and must not be used for production access control.',
    });
  } catch (error) {
    next(error);
  }
}

export function requireDemoIdentity(request, _response, next) {
  try {
    ensureDemoEnabled();
    const origin = request.get('origin');
    if (origin !== env.clientOrigin) throw new HttpError(403, 'ORIGIN_REJECTED', 'Draft writes are accepted only from the configured client origin.');
    if (request.get('x-human-consent') !== 'approved') {
      throw new HttpError(403, 'CONSENT_REQUIRED', 'An explicit application confirmation is required before staging a draft.');
    }
    const identityId = parseIdentity(request);
    if (!identityId) throw new HttpError(401, 'DEMO_SESSION_REQUIRED', 'Request a server-issued demo session before staging a draft.');
    request.demoOwnerHash = createHash('sha256').update(identityId).digest('hex');
    next();
  } catch (error) {
    next(error);
  }
}

export function requireDemoSession(request, _response, next) {
  try {
    ensureDemoEnabled();
    const identityId = parseIdentity(request);
    if (!identityId) throw new HttpError(401, 'DEMO_SESSION_REQUIRED', 'Request a server-issued demo session first.');
    request.demoOwnerHash = createHash('sha256').update(identityId).digest('hex');
    next();
  } catch (error) {
    next(error);
  }
}

export { cookieName };
