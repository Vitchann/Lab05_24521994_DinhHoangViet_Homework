import admin from 'firebase-admin';
import { env } from '../config/env.js';

let auth;
export function getFirebaseAuth() {
  if (!auth) {
    const app = admin.apps[0] || admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebaseProjectId,
        clientEmail: env.firebaseClientEmail,
        privateKey: env.firebasePrivateKey,
      }),
    });
    auth = admin.auth(app);
  }
  return auth;
}
