import { createServer, type Server } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

// Throwaway stand-ins for the database and the file storage, so tests run the
// real server code without an account, a network or anybody's real data.

const MIGRATIONS = fileURLToPath(
  new URL('../../prisma/migrations', import.meta.url)
);

// An empty Postgres in memory, with the project's migrations applied.
export async function startDatabase(port = 0) {
  const db = await PGlite.create();
  const folders = readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const folder of folders) {
    await db.exec(
      readFileSync(`${MIGRATIONS}/${folder}/migration.sql`, 'utf8')
    );
  }
  const server = new PGLiteSocketServer({
    db,
    port,
    host: '127.0.0.1',
    maxConnections: 20,
  });
  await server.start();
  return {
    url: `postgresql://postgres:postgres@${server.getServerConn()}/postgres?sslmode=disable`,
    stop: async () => {
      await server.stop();
      await db.close();
    },
  };
}

// The few S3 calls the app makes: put, list, delete many, and public reads.
export async function startStorage(port = 0) {
  const files = new Map<string, { body: Buffer; type?: string; at: Date }>();
  const server: Server = createServer((request, response) => {
    const url = new URL(request.url!, 'http://storage');
    const key = decodeURIComponent(url.pathname.split('/').slice(2).join('/'));
    const chunks: Buffer[] = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => {
      const body = Buffer.concat(chunks);
      response.setHeader('access-control-allow-origin', '*');
      response.setHeader('access-control-allow-headers', '*');
      response.setHeader('access-control-allow-methods', 'GET, PUT');
      if (request.method === 'PUT') {
        files.set(key, {
          body,
          type: request.headers['content-type'],
          at: new Date(),
        });
        return response.end();
      }
      if (request.method === 'POST' && url.searchParams.has('delete')) {
        for (const [, name] of body.toString().matchAll(/<Key>(.*?)<\/Key>/g)) {
          files.delete(name);
        }
        response.setHeader('content-type', 'application/xml');
        return response.end('<DeleteResult/>');
      }
      if (request.method === 'GET' && url.searchParams.has('list-type')) {
        const prefix = url.searchParams.get('prefix') ?? '';
        const after = url.searchParams.get('continuation-token') ?? '';
        const found = [...files.keys()]
          .filter((name) => name.startsWith(prefix) && name > after)
          .sort();
        const page = found.slice(0, 1000);
        response.setHeader('content-type', 'application/xml');
        return response.end(
          `<ListBucketResult><IsTruncated>${found.length > 1000}</IsTruncated>${
            found.length > 1000
              ? `<NextContinuationToken>${page.at(-1)}</NextContinuationToken>`
              : ''
          }${page
            .map(
              (name) =>
                `<Contents><Key>${name}</Key><LastModified>${files.get(name)!.at.toISOString()}</LastModified></Contents>`
            )
            .join('')}</ListBucketResult>`
        );
      }
      const file = files.get(key);
      response.statusCode = file || request.method === 'OPTIONS' ? 200 : 404;
      if (file?.type) response.setHeader('content-type', file.type);
      response.end(file?.body);
    });
  });
  await new Promise<void>((done) => server.listen(port, '127.0.0.1', done));
  const { port: used } = server.address() as AddressInfo;
  return {
    files,
    url: `http://127.0.0.1:${used}`,
    stop: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
}
