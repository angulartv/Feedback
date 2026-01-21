import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../../lib/prisma'
import { getTokenFromReq, verifyToken } from '../../../lib/auth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query as { id: string }

  if (req.method === 'DELETE') {
    const token = getTokenFromReq(req)
    const payload = verifyToken(token as string | undefined)
    if (!payload || (payload as any).role !== 'admin') return res.status(401).json({ error: 'unauthorized' })

    try {
      // delete feedback first (cascade in DB could be used but ensure removal)
      await prisma.feedback.deleteMany({ where: { projectId: id } })
      const proj = await prisma.project.delete({ where: { id } })
      return res.status(200).json(proj)
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'failed' })
    }
  }

  if (req.method === 'GET') {
    const proj = await prisma.project.findUnique({ where: { id }, include: { feedback: true } })
    if (!proj) return res.status(404).json({ error: 'not found' })
    return res.status(200).json(proj)
  }

  res.setHeader('Allow', ['GET','DELETE'])
  res.status(405).end(`Method ${req.method} Not Allowed`)
}
