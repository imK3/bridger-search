const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3456;
const TARGET = 'api.arkm.com';

// Auth config - load from config.json if exists, otherwise use defaults
let authConfig = {
  cookie: '',
  xPayload: '',
  xTimestamp: ''
};

const configPath = path.join(__dirname, 'config.json');
function loadConfig() {
  try {
    if (fs.existsSync(configPath)) {
      const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      authConfig = { ...authConfig, ...data };
      console.log('[config] Loaded from config.json');
    } else {
      console.log('[config] No config.json found. Use POST /config to set auth or create config.json');
      console.log('[config] Example config.json:');
      console.log(JSON.stringify({ cookie: 'your_cookie', xPayload: 'your_x_payload', xTimestamp: 'your_x_timestamp' }, null, 2));
    }
  } catch (e) {
    console.error('[config] Error loading config.json:', e.message);
  }
}
loadConfig();

// Watch config.json for changes
fs.watchFile(configPath, { interval: 2000 }, () => {
  console.log('[config] config.json changed, reloading...');
  loadConfig();
});

const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  // Config endpoint
  if (req.url === '/config' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        authConfig = { ...authConfig, ...data };
        fs.writeFileSync(configPath, JSON.stringify(authConfig, null, 2));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        console.log('[config] Updated auth config');
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  if (req.url === '/config' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      hasCookie: !!authConfig.cookie,
      hasPayload: !!authConfig.xPayload,
      hasTimestamp: !!authConfig.xTimestamp,
      cookiePreview: authConfig.cookie ? authConfig.cookie.substring(0, 40) + '...' : '',
    }));
    return;
  }

  // Serve static files
  if (req.url === '/' || req.url === '/index.html') {
    const htmlPath = path.join(__dirname, 'index.html');
    fs.readFile(htmlPath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('index.html not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(data);
    });
    return;
  }

  // Proxy to Arkham API
  const targetUrl = `https://${TARGET}${req.url}`;
  console.log(`[proxy] ${req.method} ${req.url}`);

  const options = {
    hostname: TARGET,
    path: req.url,
    method: req.method,
    headers: {
      'Accept': 'application/json, text/plain, */*',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      'Origin': 'https://intel.arkm.com',
      'Referer': 'https://intel.arkm.com/',
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
      'sec-ch-ua': '"Chromium";v="146", "Not-A.Brand";v="24", "Google Chrome";v="146"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"macOS"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-site',
    }
  };

  if (authConfig.cookie) options.headers['Cookie'] = authConfig.cookie;
  if (authConfig.xPayload) options.headers['x-payload'] = authConfig.xPayload;
  if (authConfig.xTimestamp) options.headers['x-timestamp'] = authConfig.xTimestamp;

  const proxyReq = https.request(options, (proxyRes) => {
    // Collect compressed response and pipe as-is
    res.writeHead(proxyRes.statusCode, {
      'Content-Type': proxyRes.headers['content-type'] || 'application/json',
      'Access-Control-Allow-Origin': '*',
    });

    // Decompress if needed
    const encoding = proxyRes.headers['content-encoding'];
    if (encoding === 'br' || encoding === 'gzip' || encoding === 'deflate') {
      const zlib = require('zlib');
      let decompress;
      if (encoding === 'br') decompress = zlib.createBrotliDecompress();
      else if (encoding === 'gzip') decompress = zlib.createGunzip();
      else decompress = zlib.createInflate();
      proxyRes.pipe(decompress).pipe(res);
    } else {
      proxyRes.pipe(res);
    }
  });

  proxyReq.on('error', (e) => {
    console.error('[proxy] Error:', e.message);
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Proxy error: ' + e.message }));
  });

  proxyReq.end();
});

server.listen(PORT, () => {
  console.log(`\n  Bridger Search Proxy running at http://localhost:${PORT}`);
  console.log(`  Open http://localhost:${PORT} in your browser\n`);
  if (!authConfig.cookie) {
    console.log('  WARNING: No auth configured. Create config.json or POST /config\n');
  }
});
