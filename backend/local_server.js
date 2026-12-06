const http = require('http');

const PORT = Number(process.env.PORT) || 5000;

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': 'http://localhost:3000',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'OPTIONS,POST,GET',
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, {
      ok: false,
      mode: 'aws-required',
      message: 'Configure an API Gateway URL for image generation.',
    });
  }

  if (req.method === 'POST' && req.url === '/test/stabled') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) req.destroy();
    });

    req.on('end', () => {
      try {
        const payload = raw ? JSON.parse(raw) : {};
        const prompt = typeof payload.data === 'string' ? payload.data.trim() : '';

        if (!prompt) {
          return sendJson(res, 400, { error: 'Prompt "data" is required.' });
        }

        return sendJson(res, 503, {
          error:
            'Local mock image generation is disabled. Configure REACT_APP_API_URL or an API Gateway proxy.',
          code: 'AWS_BACKEND_REQUIRED',
        });
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON request body.' });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Development API placeholder listening on http://localhost:${PORT}`);
    console.log('No fake image responses are generated. Configure a real AWS API Gateway URL.');
  });
}

module.exports = server;
