import type { NextApiRequest, NextApiResponse } from 'next'
import { signToken } from '../../../lib/auth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: 'password required' });
  if (password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: 'invalid password' });
  const token = signToken({ role: 'admin' });
  // set cookie
  res.setHeader('Set-Cookie', `token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}`);
  // also return token in body for local clients (not HttpOnly)
  return res.status(200).json({ ok: true, token });
}
