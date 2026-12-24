// Deploys dist/ to Firebase Hosting using your gcloud login, so the Firebase CLI isn't needed.
// Usage: npm run deploy   (builds first)
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const SITE = 'gillinotred';
const PROJECT = 'gillinotred';
const API = 'https://firebasehosting.googleapis.com/v1beta1';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));

const token = execSync('gcloud auth print-access-token', { encoding: 'utf8' }).trim();
const headers = { Authorization: `Bearer ${token}`, 'x-goog-user-project': PROJECT, 'Content-Type': 'application/json' };

async function call(method, url, body) {
  const res = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} failed (${res.status}): ${text}`);
  return text ? JSON.parse(text) : {};
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = new Map(); // path -> { hash, gz }
for (const file of walk(DIST)) {
  const gz = gzipSync(readFileSync(file), { level: 9 });
  files.set('/' + relative(DIST, file), { hash: createHash('sha256').update(gz).digest('hex'), gz });
}

const config = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url), 'utf8')).hosting;
const version = await call('POST', `${API}/sites/${SITE}/versions`, {
  config: {
    rewrites: config.rewrites.map((r) => ({ glob: r.source, path: r.destination })),
    headers: config.headers.map((h) => ({ glob: h.source, headers: Object.fromEntries(h.headers.map((x) => [x.key, x.value])) })),
  },
});

const populate = await call('POST', `${API}/${version.name}:populateFiles`, {
  files: Object.fromEntries([...files].map(([path, f]) => [path, f.hash])),
});
const needed = new Set(populate.uploadRequiredHashes ?? []);
for (const f of files.values()) {
  if (!needed.has(f.hash)) continue;
  const res = await fetch(`${populate.uploadUrl}/${f.hash}`, {
    method: 'POST',
    headers: { Authorization: headers.Authorization, 'x-goog-user-project': PROJECT, 'Content-Type': 'application/octet-stream' },
    body: f.gz,
  });
  if (!res.ok) throw new Error(`Upload failed (${res.status}): ${await res.text()}`);
}

await call('PATCH', `${API}/${version.name}?update_mask=status`, { status: 'FINALIZED' });
await call('POST', `${API}/sites/${SITE}/releases?versionName=${version.name}`);
console.log(`Deployed ${files.size} files (${needed.size} uploaded) to https://${SITE}.web.app`);
