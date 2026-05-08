import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

// ---------------------------------------------------------------------------
// R2 client (S3-compatible)
// ---------------------------------------------------------------------------

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;
const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, "");

export const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build the public CDN URL for an object key. */
export function r2PublicUrl(key: string): string {
  return `${R2_PUBLIC_URL}/${key}`;
}

/** Returns true if a stored path is an R2 public URL. */
export function isR2Url(value: string): boolean {
  return value.startsWith(R2_PUBLIC_URL + "/");
}

/** Extract the object key from an R2 public URL. */
export function r2KeyFromUrl(url: string): string {
  return url.slice(R2_PUBLIC_URL.length + 1);
}

// ---------------------------------------------------------------------------
// Core operations
// ---------------------------------------------------------------------------

/** Upload a File/Blob to R2 and return its public URL. */
export async function r2Put(
  key: string,
  file: File | Blob,
  contentType: string,
): Promise<string> {
  const bytes = await file.arrayBuffer();
  await r2Client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: Buffer.from(bytes),
      ContentType: contentType,
    }),
  );
  return r2PublicUrl(key);
}

/** Upload raw bytes (Buffer / Uint8Array) to R2 and return its public URL. */
export async function r2PutBuffer(
  key: string,
  buffer: Buffer | Uint8Array,
  contentType: string,
): Promise<string> {
  await r2Client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }),
  );
  return r2PublicUrl(key);
}

/** Delete an object from R2 by its public URL or key. */
export async function r2Delete(urlOrKey: string): Promise<void> {
  const key = urlOrKey.startsWith("http") ? r2KeyFromUrl(urlOrKey) : urlOrKey;
  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
    }),
  );
}

/** Get a ReadableStream for an R2 object (for server-side proxying). */
export async function r2GetStream(
  urlOrKey: string,
): Promise<{ stream: ReadableStream<Uint8Array>; contentLength?: number }> {
  const key = urlOrKey.startsWith("http") ? r2KeyFromUrl(urlOrKey) : urlOrKey;
  const response = await r2Client.send(
    new GetObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
    }),
  );

  if (!response.Body) {
    throw new Error("الملف غير موجود في التخزين.");
  }

  const stream = response.Body.transformToWebStream() as ReadableStream<Uint8Array>;
  const contentLength = response.ContentLength;

  return { stream, contentLength };
}
