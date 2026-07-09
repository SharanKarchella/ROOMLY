import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

export const s3 = new S3Client({
  region: process.env.AWS_REGION ?? 'auto',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
  ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT } : {}),
});

const BUCKET = process.env.S3_BUCKET!;
const CDN = process.env.CLOUDFRONT_DOMAIN
  ? `https://${process.env.CLOUDFRONT_DOMAIN}`
  : process.env.S3_ENDPOINT
  ? `${process.env.S3_ENDPOINT}/${BUCKET}`
  : `https://${BUCKET}.s3.${process.env.AWS_REGION ?? 'us-east-1'}.amazonaws.com`;

export function getCdnUrl(key: string): string {
  return `${CDN}/${key}`;
}

/** True when the URL points at this app's own uploads bucket/CDN. */
export function isAppUploadUrl(url: string): boolean {
  return url.startsWith(`${CDN}/uploads/`);
}

export async function createUploadPresignUrl(
  contentType: string,
  contentLength: number
): Promise<{ uploadUrl: string; key: string; fileUrl: string }> {
  const ext = contentType.split('/')[1] ?? 'jpg';
  const key = `uploads/${randomUUID()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
    Metadata: { uploaded: Date.now().toString() },
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return { uploadUrl, key, fileUrl: getCdnUrl(key) };
}

export async function uploadBuffer(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<string> {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return getCdnUrl(key);
}

export async function downloadToBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function deleteObject(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export function outputKey(renderId: string, index: number, watermarked: boolean): string {
  const suffix = watermarked ? 'wm' : 'hd';
  return `renders/${renderId}/${index}_${suffix}.jpg`;
}
