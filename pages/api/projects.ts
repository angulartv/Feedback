import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../lib/prisma'
import { getTokenFromReq, verifyToken } from '../../lib/auth'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const method = req.method?.toUpperCase() || 'GET';

  if (method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (method === 'GET') {
    const projects = await prisma.project.findMany({ include: { feedback: true } });
    return res.status(200).json(projects);
  }

  if (method === 'POST') {
    // require admin token
    const token = getTokenFromReq(req);
    const payload = verifyToken(token as string | undefined);
    if (!payload || (payload as any).role !== 'admin') return res.status(401).json({ error: 'unauthorized' });

    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'title required' });
    const project = await prisma.project.create({ data: { title } });
    return res.status(201).json(project);
  }

  res.setHeader('Allow', ['GET', 'POST', 'OPTIONS']);
  res.status(405).end(`Method ${req.method} Not Allowed`);
}
