// Mints a LiveKit access token so a browser can join a game room.
// GET /api/token?room=<room>&name=<display name>&id=<the player's id for this tab>
// Needs Vercel env vars: LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk';

const clean = (s, max) => String(s || '').replace(/[^\w\- ]/g, '').trim().slice(0, max);
const MAX_CREW = 8; // keep in step with NETC.max in index.html

export default async function handler(req, res) {
  // trim: a value pasted into Vercel with a stray space or newline signs tokens LiveKit rejects as "invalid token"
  const [LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET] = ['LIVEKIT_URL', 'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET'].map(k => (process.env[k] || '').trim());
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    res.status(500).json({ error: 'LiveKit env vars are not set on the server' });
    return;
  }
  const room = clean(req.query.room, 40) || 'tidewater';
  const name = clean(req.query.name, 24) || 'diver';
  // A stable id per browser tab: rejoining after a reload replaces the old connection instead of leaving a ghost diver.
  const id = String(req.query.id || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16);
  const identity = id.length >= 8 ? `p-${id}` : `${name}-${Math.random().toString(36).slice(2, 8)}`;

  // A full crew gets a clear answer here: the voice server would only drop the connection without saying why.
  // Rejoining (same id, after a reload) is always allowed, since the new connection replaces the old one.
  try {
    const rs = new RoomServiceClient(LIVEKIT_URL.replace(/^ws/, 'http'), LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
    const inRoom = await rs.listParticipants(room);
    if (inRoom.length >= MAX_CREW && !inRoom.some(p => p.identity === identity)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(409).json({ error: `This crew is full (${MAX_CREW} divers).`, full: true });
      return;
    }
  } catch (e) { /* no such room yet, or the check failed: let the voice server decide */ }

  // 30 minutes is plenty to join: once connected, the voice server keeps refreshing the pass by itself.
  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: '30m' });
  at.addGrant({
    roomJoin: true, room, canSubscribe: true, canPublishData: true,
    canPublish: true, canPublishSources: [TrackSource.MICROPHONE], // voice only: no camera or screen sharing
  });
  // Applied when the room is first created: a crew holds at most MAX_CREW divers, and an empty room closes after 5 minutes.
  // A plain object on purpose: the RoomConfiguration class writes out every field, and voice servers older than the SDK reject
  // the token over fields they don't know yet.
  at.roomConfig = { maxParticipants: MAX_CREW, emptyTimeout: 300, departureTimeout: 20 };

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ url: LIVEKIT_URL, token: await at.toJwt(), identity, room });
}
