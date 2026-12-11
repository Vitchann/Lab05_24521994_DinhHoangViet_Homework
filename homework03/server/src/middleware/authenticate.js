export function createAuthentication(verifyIdToken) {
  return async function authenticate(request, response, next) {
    const match = /^Bearer\s+(.+)$/i.exec(request.get('authorization') || '');
    if (!match) return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'A Firebase ID token is required.' } });
    try {
      const token = await verifyIdToken(match[1]);
      if (!token?.uid) throw new Error('Token has no uid.');
      request.user = {
        uid: token.uid,
        name: typeof token.name === 'string' && token.name.trim() ? token.name.trim().slice(0, 100) : 'Member',
        role: token.admin === true ? 'admin' : 'member',
      };
      next();
    } catch {
      response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'The Firebase ID token is invalid or expired.' } });
    }
  };
}
