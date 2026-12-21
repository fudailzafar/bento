import {
  S3Client,
  PutObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { UPLOAD_CACHE_CONTROL } from '@/lib/media-types';
import { storageEnv } from './env';

// The client and bucket are made on first use, so a build or a page that
// never touches storage does not need its settings.
let client: S3Client | undefined;
function storage() {
  const env = storageEnv();
  client ??= new S3Client({
    region: 'auto',
    endpoint:
      env.R2_ENDPOINT ??
      `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: !!env.R2_ENDPOINT,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
  return { client, bucket: env.R2_BUCKET_NAME };
}

const publicUrlFor = (key: string) =>
  `${storageEnv().NEXT_PUBLIC_R2_PUBLIC_URL.replace(/\/$/, '')}/${key}`;

export async function uploadToR2({
  key,
  body,
  contentType,
}: {
  key: string;
  body: Buffer | Uint8Array | Blob;
  contentType: string;
}) {
  const { client, bucket } = storage();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body as Buffer | Uint8Array,
      ContentType: contentType,
      CacheControl: UPLOAD_CACHE_CONTROL,
    })
  );
  return publicUrlFor(key);
}

export async function getR2PresignedUploadUrl({
  key,
  contentType,
  contentLength,
  expiresIn = 600,
}: {
  key: string;
  contentType: string;
  // Signed into the URL: an upload of any other size is refused by R2.
  contentLength: number;
  expiresIn?: number;
}) {
  const { client, bucket } = storage();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn,
    // Keep the type and length in the signature.
    signableHeaders: new Set(['content-type', 'content-length']),
  });
  return { uploadUrl, publicUrl: publicUrlFor(key) };
}

// An empty object: its name is all there is to it.
export async function putMarker(key: string) {
  const { client, bucket } = storage();
  await client.send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: '' })
  );
}

// Up to a thousand objects under `prefix`, and where the next ones start.
export async function listR2Page(prefix: string, token?: string) {
  const { client, bucket } = storage();
  const page = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      ContinuationToken: token,
    })
  );
  const objects = (page.Contents ?? []).flatMap(({ Key, LastModified }) =>
    Key && LastModified ? [{ key: Key, modified: LastModified }] : []
  );
  return {
    objects,
    keys: objects.map(({ key }) => key),
    next: page.NextContinuationToken,
  };
}

// Every object under `prefix`, with when it was last written.
export async function listR2Objects(prefix: string) {
  const all: { key: string; modified: Date }[] = [];
  let token: string | undefined;
  do {
    const { objects, next } = await listR2Page(prefix, token);
    all.push(...objects);
    token = next;
  } while (token);
  return all;
}

export async function deleteManyFromR2(keys: string[]) {
  // One request deletes up to 1000 objects.
  const { client, bucket } = storage();
  for (let i = 0; i < keys.length; i += 1000) {
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );
  }
}
