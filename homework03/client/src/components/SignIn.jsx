import { signInWithPopup } from 'firebase/auth';
import { auth, firebaseConfigured, googleProvider } from '../lib/firebase.js';

export default function SignIn({ error, onError }) {
  async function signIn() {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (failure) {
      onError(failure.message || 'Google sign-in failed.');
    }
  }

  return <main className="signin-page">
    <section className="signin-card" aria-labelledby="welcome-title">
      <span className="wordmark">two<span>rooms</span></span>
      <p className="eyebrow">A SMALL PLACE TO TALK</p>
      <h1 id="welcome-title">Make room for a good conversation.</h1>
      <p>Sign in to join either conversation. Your messages are saved to their room and shared only with signed-in members.</p>
      {!firebaseConfigured && <p className="form-error" role="alert">Firebase is not configured. Create client/.env from .env.example and add the public Firebase app settings.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="google-button" type="button" disabled={!firebaseConfigured} onClick={signIn}>
        <span aria-hidden="true">G</span> Continue with Google
      </button>
      <small>Private rooms · verified sign-in · no public channels</small>
    </section>
  </main>;
}
