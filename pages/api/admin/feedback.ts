import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../../lib/prisma'
import { getTokenFromReq, verifyToken } from '../../../lib/auth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // All admin endpoints require auth
  const token = getTokenFromReq(req)
  const payload = verifyToken(token as string | undefined)
  if (!payload || (payload as any).role !== 'admin') {
    return res.status(401).json({ error: 'unauthorized' })
  }

  // GET: List all feedbacks with filters and pagination
  if (req.method === 'GET') {
    const { projectId, tag, status, page = '1', limit = '20' } = req.query
    const skip = (parseInt(page as string, 10) - 1) * parseInt(limit as string, 10)
    const take = parseInt(limit as string, 10)

    const where: any = {}
    if (projectId) where.projectId = projectId
    if (tag) where.tag = tag
    if (status) where.status = status

    const [feedbacks, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        include: { project: { select: { id: true, title: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.feedback.count({ where }),
    ])

    return res.status(200).json({ feedbacks, total, page: parseInt(page as string, 10), limit: take })
  }

  // PATCH: Update feedback status
  if (req.method === 'PATCH') {
    const { id, status } = req.body
    if (!id || !status) return res.status(400).json({ error: 'id and status required' })
    if (!['pending', 'reviewed', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'status must be pending, reviewed, or resolved' })
    }

    const updated = await prisma.feedback.update({ where: { id }, data: { status } })
    return res.status(200).json(updated)
  }

  // DELETE: Remove feedback
  if (req.method === 'DELETE') {
    const { id } = req.body
    if (!id) return res.status(400).json({ error: 'id required' })

    await prisma.feedback.delete({ where: { id } })
    return res.status(200).json({ ok: true })
  }

  res.setHeader('Allow', ['GET', 'PATCH', 'DELETE'])
  res.status(405).end(`Method ${req.method} Not Allowed`)
}
