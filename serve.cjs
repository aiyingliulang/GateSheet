require('./build.cjs');
const http = require('node:http');
const fs = require('node:fs');
const index = fs.readFileSync('dist/index.html');
const routes = new Map([
  ['/', ['text/html', index]],
  ['/index.html', ['text/html', index]],
  ['/health.json', ['application/json', fs.readFileSync('dist/health.json')]]
]);

module.exports = function start(port) {
  return http.createServer((req, res) => {
    const route = routes.get(req.url.split('?')[0]);
    if (!route) return res.writeHead(404).end();
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    const [type, data] = route;
    res.writeHead(200, {'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store'});
    res.end(data);
  }).listen(port, '127.0.0.1');
};

if (require.main === module) {
  const server = module.exports(Number(process.argv[2] ?? 8080));
  server.once('listening', () => console.log('http://127.0.0.1:' + server.address().port + '/'));
}
