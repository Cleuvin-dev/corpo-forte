const { createHash, timingSafeEqual } = require('node:crypto');

function matches(secret, candidate) {
  const digest = value => createHash('sha256').update(value).digest();
  return typeof candidate === 'string' && timingSafeEqual(digest(secret), digest(candidate));
}

module.exports = async function sync(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status, data) => res.status(status).json(data);
  if (req.method !== 'GET' && req.method !== 'PUT') {
    res.setHeader('Allow', 'GET, PUT');
    return reply(405, { error: 'method' });
  }
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret, CORPO_FORTE_ACCESS_KEY: access } = process.env;
  if (!url || !secret || !access || access.length < 24) return reply(503, { error: 'configuration' });
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!matches(access, token)) return reply(401, { error: 'access' });

  const table = new URL('/rest/v1/corpo_forte_sync', url);
  table.searchParams.set('select', 'revision,snapshot');
  const headers = { apikey: secret, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  try {
    if (req.method === 'GET') {
      table.searchParams.set('id', 'eq.1');
      const response = await fetch(table, { headers });
      if (!response.ok) return reply(502, { error: 'database' });
      const [row] = await response.json();
      return reply(200, row ?? { revision: 0, snapshot: null });
    }

    let body;
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
    catch { return reply(400, { error: 'data' }); }
    const { revision, snapshot } = body ?? {};
    if (!Number.isInteger(revision) || revision < 0 || revision >= 2147483647 ||
        snapshot?.version !== 1 || !Array.isArray(snapshot.sessions) || !Array.isArray(snapshot.upgrades)) {
      return reply(400, { error: 'data' });
    }
    if (Buffer.byteLength(JSON.stringify(snapshot)) > 1024 * 1024) return reply(413, { error: 'size' });
    const next = { revision: revision + 1, snapshot };
    if (revision > 0) {
      table.searchParams.set('id', 'eq.1');
      table.searchParams.set('revision', 'eq.' + revision);
    }
    const response = await fetch(table, {
      method: revision === 0 ? 'POST' : 'PATCH',
      headers,
      body: JSON.stringify(revision === 0 ? { id: 1, ...next } : next)
    });
    if (response.status === 409) return reply(409, { error: 'conflict' });
    if (!response.ok) return reply(502, { error: 'database' });
    const [row] = await response.json();
    return row ? reply(200, { revision: row.revision }) : reply(409, { error: 'conflict' });
  } catch {
    return reply(502, { error: 'database' });
  }
};
