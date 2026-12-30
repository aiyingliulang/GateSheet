// Frozen release. Review both files and the inline CSP before updating hashes.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
process.chdir(__dirname);
const pins = {
  'index.html': '2003584a29d0ad91d0d23834cccabd98731c8b569933a79d8da93c1186b991d4',
  'health.json': 'f85567d3aa3cace201e474553790ee675f4ef4605784a8aff426c494eab67fbe'
};
function inspect(dir) {
  assert(fs.lstatSync(dir).isDirectory(), dir);
  assert.deepEqual(fs.readdirSync(dir).sort(), Object.keys(pins).sort());
  for (const [name, hash] of Object.entries(pins)) {
    const path = dir + '/' + name;
    assert(fs.lstatSync(path).isFile(), path);
    assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'), hash, path);
  }
}
inspect('public');
assert.equal(JSON.parse(fs.readFileSync('public/health.json','utf8')).index_sha256, pins['index.html']);
try {
  fs.mkdirSync('dist');
} catch (e) {
  if (e.code !== 'EEXIST') throw e;
  inspect('dist');
}
for (const name of Object.keys(pins)) {
  if (!fs.existsSync('dist/'+name)) fs.copyFileSync('public/'+name,'dist/'+name,fs.constants.COPYFILE_EXCL);
}
inspect('dist');
console.log('GateSheet dist verified', pins['index.html']);
