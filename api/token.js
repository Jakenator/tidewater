// Mints a LiveKit access token so a browser can join a game room.
// GET /api/token?room=<room>&name=<display name>
// Needs Vercel env vars: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
import { AccessToken } from 'livekit-server-sdk';

const clean = (s, max) => String(s || '').replace(/[^\w\- ]/g, '').trim().slice(0, max);

export default async function handler(req, res) {
  // trim: a value pasted into Vercel with a stray space or newline signs tokens LiveKit rejects as "invalid token"
  const [LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET] = ['LIVEKIT_URL', 'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET'].map(k => (process.env[k] || '').trim());
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    res.status(500).json({ error: 'LiveKit env vars are not set on the server' });
    return;
  }
  const room = clean(req.query.room, 40) || 'tidewater';
  const name = clean(req.query.name, 24) || 'diver';
  const identity = `${name}-${Math.random().toString(36).slice(2, 8)}`;

  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: '6h' });
  at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true });

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ url: LIVEKIT_URL, token: await at.toJwt(), identity, room });
}
