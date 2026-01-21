import type { NextApiRequest, NextApiResponse } from 'next'
import { getTokenFromReq, verifyToken } from '../../../lib/auth'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = getTokenFromReq(req)
  const payload = verifyToken(token as string | undefined)
  if (!payload) return res.status(401).json({ ok: false })
  return res.status(200).json({ ok: true, payload })
}
