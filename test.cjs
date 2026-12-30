const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { promisify } = require('node:util');
const run = promisify(require('node:child_process').execFile);
const server = require('./serve.cjs')(0);

server.once('listening', async () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  try {
    for (const path of ['', 'index.html', 'health.json', 'amplify.jsonc', 'amplify.yml', 'build.cjs', '.env']) {
      const response = await fetch(url + path);
      const visible = ['', 'index.html', 'health.json'].includes(path);
      assert.equal(response.status, visible ? 200 : 404);
      if (visible) assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync('public/' + (path || 'index.html')));
      console.log('GET /' + path, response.status, 'PASS');
    }
    const head = await fetch(url + 'health.json', {method: 'HEAD'});
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
    console.log('HEAD /health.json 200 PASS');
    for (const script of ['csp.cjs', 'flow.cjs']) {
      const {stdout} = await run(process.execPath, [script, url]);
      process.stdout.write(stdout);
    }
  } finally {
    server.close();
  }
});
