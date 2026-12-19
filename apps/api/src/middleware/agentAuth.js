const crypto = require('crypto');

/** True when the request carries X-Agent-Token equal to MARKETING_AGENT_TOKEN (apps/api/.env). */
function hasAgentToken(req) {
  const token = String(req.headers['x-agent-token'] || '');
  const expected = process.env.MARKETING_AGENT_TOKEN || '';
  return Boolean(token && expected && token.length === expected.length
    && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected)));
}

/** For the marketing agents on the server: token only, no admin login. */
function requireAgent(req, res, next) {
  if (hasAgentToken(req)) return next();
  return res.status(401).json({ error: 'Agent token required' });
}

module.exports = { hasAgentToken, requireAgent };
