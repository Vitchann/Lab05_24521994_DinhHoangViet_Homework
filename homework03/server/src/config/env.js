const required = ['MONGODB_URI', 'CLIENT_ORIGIN', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'PUSHER_APP_ID', 'PUSHER_KEY', 'PUSHER_SECRET', 'PUSHER_CLUSTER'];
const missing = required.filter((name) => !process.env[name] || process.env[name].startsWith('replace_locally'));
if (missing.length && process.env.NODE_ENV !== 'test') throw new Error(`Missing server environment values: ${missing.join(', ')}`);

export const env = {
  port: Number(process.env.PORT || 3003),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hw03_test?replicaSet=rs0',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  pusher: {
    appId: process.env.PUSHER_APP_ID,
    key: process.env.PUSHER_KEY,
    secret: process.env.PUSHER_SECRET,
    cluster: process.env.PUSHER_CLUSTER,
    useTLS: true,
  },
};
