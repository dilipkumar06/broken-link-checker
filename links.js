#!/usr/bin/env node
'use strict';

function extractLinks(html, base) {
  const found = new Set();
  const body = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '');
  for (const m of body.matchAll(/<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    try {
      const u = new URL((m[1] ?? m[2] ?? m[3]).replace(/&amp;/g, '&'), base);
      if (!/^https?:$/.test(u.protocol)) continue;
      u.hash = '';
      found.add(u.href);
    } catch { /* not a usable URL */ }
  }
  return [...found];
}

async function status(url) {
  const get = (method) => fetch(url, { method, signal: AbortSignal.timeout(15000) });
  try {
    let res = await get('HEAD');
    if (res.status >= 400) res = await get('GET'); // some servers reject HEAD
    await res.body?.cancel();
    return res.status;
  } catch {
    return 'no response';
  }
}

async function check(page, delayMs = 200) {
  const res = await fetch(page, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Page returned HTTP ${res.status}`);
  const broken = [];
  const links = extractLinks(await res.text(), res.url);
  for (const url of links) {
    const code = await status(url);
    if (code === 'no response' || code >= 400) broken.push({ url, code });
    await new Promise((done) => setTimeout(done, delayMs));
  }
  return { total: links.length, broken };
}

module.exports = { extractLinks, check };
if (require.main === module) {
  const page = process.argv[2];
  if (!page) { console.error('Usage: node links.js https://example.com/page'); process.exit(1); }
  check(page).then(({ total, broken }) => {
    broken.forEach((b) => console.log(`${b.code}\t${b.url}`));
    console.log(`${total} links checked, ${broken.length} broken`);
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
