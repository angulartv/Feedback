import type { NextApiRequest, NextApiResponse } from 'next'
import { prisma } from '../../lib/prisma'
import fs from 'fs/promises'
import path from 'path'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();
  const { projectId, name, text, tag, x, y, imageBase64 } = req.body;
  if (!projectId || !text) return res.status(400).json({ error: 'projectId and text required' });

  let imagePath = null;
  if (imageBase64) {
    try {
      const matches = imageBase64.match(/^data:(.+);base64,(.+)$/);
      if (matches) {
        const mime = matches[1];
        const ext = mime.split('/')[1] || 'png';
        const data = matches[2];
        const buffer = Buffer.from(data, 'base64');
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
        await fs.mkdir(uploadsDir, { recursive: true });
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const filepath = path.join(uploadsDir, filename);
        await fs.writeFile(filepath, buffer as unknown as Uint8Array);
        imagePath = `/uploads/${filename}`;
      }
    } catch (err) {
      console.error('save image', err);
    }
  }

  const fb = await prisma.feedback.create({ data: { projectId, name, text, tag, x: x ?? null, y: y ?? null, imagePath } });
  res.status(201).json(fb);
}
