// Trusted host loader for public_science_adapter.mjs (ORC03 #7322487848 + correction #7322532899). The adapter only
// compares the metadata a loader returns; this loader is what makes that metadata true. For each pinned source it
// (1) asks the host whether the repository is public now, (2) asks which blob the path holds at the pinned commit,
// (3) fetches the bytes and recomputes their Git blob id itself. A source enters the cache only when all three agree
// with the pin; read() is synchronous (the adapter calls it synchronously) and answers only from that cache.
// Nothing here is loaded by public/: it is a host (atlas) boundary, not a served feature.
import { createHash } from 'node:crypto';

export function gitBlobId(bytes) {
  const b = Buffer.from(bytes);
  return createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + b.length + '\0'), b])).digest('hex');
}
const keyOf = (s) => [s.repository, s.commit, s.path].join('\n');
const PIN = /^[0-9a-f]{40}$/, REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, PATH = /^(?!\/)(?!.*\.\.)[A-Za-z0-9_./-]{1,200}$/;
export function validPin(s) {
  return !!s && typeof s === 'object' && REPO.test(s.repository || '') && PATH.test(s.path || '') && PIN.test(s.commit || '') && PIN.test(s.blob || '');
}

// host = { visibility(repo) → 'public'|…, treeBlob(repo, commit, path) → sha, bytes(repo, commit, path) → Buffer }
export async function prefetch(sources, host, limit = 262144) {
  const cache = new Map(), refused = [];
  for (const s of sources) {
    const why = !validPin(s) ? 'pin_malformed' : null;
    if (why) { refused.push({ source: s, cause: why }); continue; }
    try {
      const vis = await host.visibility(s.repository);
      if (vis !== 'public') { refused.push({ source: s, cause: 'repository_not_public' }); continue; }
      const tb = await host.treeBlob(s.repository, s.commit, s.path);
      if (tb !== s.blob) { refused.push({ source: s, cause: 'path_not_this_blob_at_commit' }); continue; }
      const b = Buffer.from(await host.bytes(s.repository, s.commit, s.path));
      if (b.length > limit) { refused.push({ source: s, cause: 'too_large' }); continue; }
      if (gitBlobId(b) !== s.blob) { refused.push({ source: s, cause: 'bytes_not_this_blob' }); continue; }
      const content = new TextDecoder('utf-8', { fatal: true }).decode(b);
      cache.set(keyOf(s), Object.freeze({ visibility: 'public', repository: s.repository, path: s.path, commit: s.commit, blob: s.blob, content }));
    } catch (e) { refused.push({ source: s, cause: 'host_read_failed' }); }
  }
  return { cache, refused };
}
// reader(cache) → readPinnedPublic(source): the verified record, or null. A caller-built record is never accepted.
export function reader(cache) {
  return function readPinnedPublic(s) {
    if (!validPin(s)) return null;
    const r = cache.get(keyOf(s));
    return r && r.blob === s.blob ? { ...r } : null;
  };
}
// ghHost(run): the live host through the authenticated GitHub CLI (owner session). run(args) → stdout Buffer.
export function ghHost(run) {
  const api = (path, raw) => run(['api', ...(raw ? ['-H', 'Accept: application/vnd.github.raw'] : []), path]);
  return {
    visibility: async (repo) => JSON.parse(api('repos/' + repo).toString()).visibility,
    treeBlob: async (repo, commit, path) => JSON.parse(api('repos/' + repo + '/contents/' + path + '?ref=' + commit).toString()).sha,
    bytes: async (repo, commit, path) => api('repos/' + repo + '/contents/' + path + '?ref=' + commit, true)
  };
}
