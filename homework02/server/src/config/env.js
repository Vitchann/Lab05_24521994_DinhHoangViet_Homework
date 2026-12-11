const port = Number(process.env.PORT || 3002);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.');
}

export const env = Object.freeze({
  port,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173',
  mongoUri: process.env.MONGODB_URI || '',
  demoIdentitySecret: process.env.DEMO_IDENTITY_SECRET || '',
  nodeEnv: process.env.NODE_ENV || 'development',
});
