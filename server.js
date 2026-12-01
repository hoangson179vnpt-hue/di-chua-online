// Máy chủ trung gian: đọc comment/quà/follow/share từ TikTok LIVE
// (thư viện TikTok-Live-Connector) rồi phát cho trang "Đi Chùa Online" qua SSE.
import http from 'node:http';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const USERNAME = (process.env.TIKTOK_USERNAME || '').replace(/^@/, '').trim();
const PORT = process.env.PORT || 3000;
const SIGN_API_KEY = process.env.SIGN_API_KEY || '';   // không bắt buộc (key Euler Stream, nâng giới hạn)
const ALLOW_TEST = process.env.ALLOW_TEST === '1';      // bật /test để thử mà không cần live

if (!USERNAME) {
  console.error('Thiếu biến môi trường TIKTOK_USERNAME (tên TikTok của bạn, không cần dấu @).');
  process.exit(1);
}

const clients = new Set();
const status = { live: false, lastError: '' };

function broadcast(obj) {
  const data = `data: ${JSON.stringify(obj)}\n\n`;
  for (const res of clients) res.write(data);
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const cors = { 'Access-Control-Allow-Origin': '*' };

  if (u.pathname === '/events') {
    res.writeHead(200, {
      ...cors,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write(`data: ${JSON.stringify({ type: 'hello', live: status.live })}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  if (u.pathname === '/test' && ALLOW_TEST) {
    // ví dụ: /test?name=An&text=1  hoặc  /test?type=gift&name=An
    const type = u.searchParams.get('type') || 'chat';
    broadcast({ type, name: u.searchParams.get('name') || 'Khách', text: u.searchParams.get('text') || '1', gift: 'Rose', count: 1, coins: Number(u.searchParams.get('coins') || 1) });
    res.writeHead(200, { ...cors, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('đã gửi');
    return;
  }

  res.writeHead(200, { ...cors, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(`Máy chủ Đi Chùa Online đang chạy.\nTài khoản: @${USERNAME}\nTikTok LIVE: ${status.live ? 'đã nối' : 'chưa nối (chờ bạn bắt đầu live)'}\nTrang đang xem: ${clients.size}\n${status.lastError ? 'Lỗi gần nhất: ' + status.lastError : ''}`);
});

// giữ kết nối SSE luôn mở
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 20000);

// ---------- Kết nối TikTok LIVE (tự thử lại) ----------
let conn = null;
let retryTimer = null;

function scheduleRetry() {
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    try { conn && conn.disconnect(); } catch (e) {}
    start();
  }, 30000); // chờ 30 giây để tránh bị giới hạn tốc độ
}

function start() {
  conn = new TikTokLiveConnection(USERNAME, SIGN_API_KEY ? { signApiKey: SIGN_API_KEY } : {});
  const who = d => (d.user && (d.user.nickname || d.user.uniqueId)) || 'Phật tử';

  conn.on(WebcastEvent.CHAT, d => broadcast({ type: 'chat', name: who(d), text: d.comment || '' }));
  conn.on(WebcastEvent.GIFT, d => {
    const t = d.giftDetails && d.giftDetails.giftType;
    if (t === 1 && !d.repeatEnd) return; // quà liên tiếp: chỉ tính khi kết thúc chuỗi
    broadcast({ type: 'gift', name: who(d), gift: (d.giftDetails && d.giftDetails.giftName) || '', count: d.repeatCount || 1,
      coins: ((d.giftDetails && d.giftDetails.diamondCount) || 1) * (d.repeatCount || 1) });
  });
  conn.on(WebcastEvent.MEMBER, d => broadcast({ type: 'join', name: who(d) }));
  conn.on(WebcastEvent.FOLLOW, d => broadcast({ type: 'follow', name: who(d) }));
  conn.on(WebcastEvent.SHARE, d => broadcast({ type: 'share', name: who(d) }));

  conn.on(ControlEvent.DISCONNECTED, ({ code, reason } = {}) => {
    console.log('Mất kết nối TikTok LIVE', code || '', reason || '');
    status.live = false; broadcast({ type: 'status', live: false }); scheduleRetry();
  });
  conn.on(ControlEvent.ERROR, ({ info } = {}) => console.error('Lỗi:', info));

  conn.connect().then(state => {
    status.live = true; status.lastError = '';
    console.log('Đã nối TikTok LIVE, roomId', state.roomId);
    broadcast({ type: 'status', live: true });
  }).catch(err => {
    status.live = false; status.lastError = String((err && err.message) || err);
    console.error('Chưa nối được (có thể bạn chưa bắt đầu live):', status.lastError);
    broadcast({ type: 'status', live: false });
    scheduleRetry();
  });
}

server.listen(PORT, () => { console.log('Máy chủ chạy ở cổng', PORT); start(); });
