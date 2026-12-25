const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { extractLinks, check } = require('../links.js');

test('resolves relative links and ignores mailto', () => {
  const links = extractLinks('<a href="/a#x">a</a><a href="mailto:x@y.com">m</a><a href=b>b</a>', 'https://s.com/d/');
  assert.deepEqual(links, ['https://s.com/a', 'https://s.com/d/b']);
});

test('finds a 404 on a local server', async (t) => {
  const server = http.createServer((q, s) => {
    if (q.url === '/') return s.end('<a href="/ok">1</a><a href="/gone">2</a>');
    s.statusCode = q.url === '/ok' ? 200 : 404;
    s.end();
  });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const out = await check(`http://localhost:${server.address().port}/`, 0);
  assert.equal(out.total, 2);
  assert.equal(out.broken.length, 1);
  assert.equal(out.broken[0].code, 404);
});
