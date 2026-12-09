export function validateMongoUri(uri) {
  // Mongoose 8 uses driver 6.x. Avoid its unpatched SRV advisory by using explicit hosts.
  if (typeof uri !== 'string' || !uri.startsWith('mongodb://')) {
    throw new Error('MONGODB_URI must use mongodb:// with explicit hosts; SRV is disabled');
  }
  const params = new URLSearchParams(uri.split('?')[1] ?? '');
  if ([...params.keys()].some(key => key.toLowerCase() === 'timeoutms')) {
    throw new Error('Experimental timeoutMS is not supported');
  }
}

export function loadConfig(env = process.env) {
  const port = Number(env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  validateMongoUri(env.MONGODB_URI);
  const clientOrigin = env.CLIENT_ORIGIN ?? 'http://localhost:5173';
  const originUrl = new URL(clientOrigin);
  if (!['http:', 'https:'].includes(originUrl.protocol) || originUrl.origin !== clientOrigin) {
    throw new Error('CLIENT_ORIGIN must be a single HTTP(S) origin without a trailing slash');
  }
  const nodeEnv = env.NODE_ENV ?? 'development';
  const demoIdentityEnabled = env.DEMO_IDENTITY_ENABLED === 'true';
  const demoIdentitySecret = env.DEMO_IDENTITY_SECRET ?? '';
  if (demoIdentityEnabled && nodeEnv === 'production') {
    throw new Error('Demo identity is forbidden in production; implement real authentication first');
  }
  if (demoIdentityEnabled && (demoIdentitySecret.length < 32 || demoIdentitySecret.startsWith('replace_'))) {
    throw new Error('Set a random DEMO_IDENTITY_SECRET with at least 32 characters');
  }
  return { port, clientOrigin, nodeEnv, demoIdentityEnabled, demoIdentitySecret, mongoUri: env.MONGODB_URI };
}
