const { createProxyMiddleware } = require('http-proxy-middleware');

// Local dev server runs at http://localhost:5000 by default.
// To proxy directly to AWS API Gateway instead, set REACT_APP_API_PROXY in .env.local.
const target =
  process.env.REACT_APP_API_PROXY || 'http://localhost:5000';

module.exports = function (app) {
  app.use(
    '/test',
    createProxyMiddleware({
      target,
      changeOrigin: true,
    })
  );
};
