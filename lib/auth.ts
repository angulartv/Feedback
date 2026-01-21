import jwt from 'jsonwebtoken';
import { NextApiRequest } from 'next';

const SECRET = process.env.JWT_SECRET || 'CHANGE_ME';

export function signToken(payload: object) {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

export function verifyToken(token?: string) {
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET);
  } catch (e) {
    return null;
  }
}

export function getTokenFromReq(req: NextApiRequest) {
  // First check Authorization header (Bearer)
  const auth = req.headers.authorization;
  if (auth && typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  // Fallback to cookie
  const cookie = req.headers.cookie as string | undefined;
  if (!cookie) return null;
  const m = cookie.match(/\btoken=([^;]+)/);
  return m ? m[1] : null;
}
