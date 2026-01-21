import type { NextApiRequest, NextApiResponse } from 'next'
import multer from 'multer'
import nextConnect from 'next-connect'
import fs from 'fs'
import path from 'path'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

// store locally under public/uploads
const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
fs.mkdirSync(uploadsDir, { recursive: true })

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir)
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname) || ''
    const name = `${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`
    cb(null, name)
  }
})

const upload = multer({ storage })

export const config = { api: { bodyParser: false } }

const handler = nextConnect<NextApiRequest, NextApiResponse>()
handler.use(upload.single('file'))

handler.post(async (req: any, res) => {
  // if S3 env present, upload to S3
  const s3Bucket = process.env.S3_BUCKET
  if (s3Bucket && req.file) {
    const s3 = new S3Client({ region: process.env.AWS_REGION })
    const body = fs.readFileSync(req.file.path)
    const key = `uploads/${req.file.filename}`
    await s3.send(new PutObjectCommand({ Bucket: s3Bucket, Key: key, Body: body }))
    // delete local file after upload
    fs.unlinkSync(req.file.path)
    return res.status(200).json({ path: `https://${s3Bucket}.s3.amazonaws.com/${key}` })
  }

  if (req.file) return res.status(200).json({ path: `/uploads/${req.file.filename}` })
  res.status(400).json({ error: 'no file uploaded' })
})

export default handler
