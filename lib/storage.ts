import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand
} from '@aws-sdk/client-s3';

let client: S3Client | null = null;

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      endpoint: process.env.S3_ENDPOINT || undefined,
      region: process.env.S3_REGION || 'auto',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || ''
      },
      forcePathStyle: true
    });
  }
  return client;
}

export function getBucket(): string {
  return process.env.S3_BUCKET || 'citac';
}

export function publicUrl(key: string): string {
  const base = (process.env.NEXT_PUBLIC_CDN_URL || process.env.S3_ENDPOINT || '').replace(/\/$/, '');
  return `${base}/${getBucket()}/${key}`;
}

export async function uploadFile(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<string> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: body,
      ContentType: contentType
    })
  );
  return publicUrl(key);
}

export async function deleteFile(key: string): Promise<void> {
  await getClient().send(
    new DeleteObjectCommand({ Bucket: getBucket(), Key: key })
  );
}
