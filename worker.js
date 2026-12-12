const TICKET_PRICE = 60000;
const BRANCHES = ['Trảng Bom', 'Hố Nai 3', 'Biên Hòa', 'Phạm Văn Thuận – Biên Hòa'];
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
function makeCode() {
  const d = new Date();
  const stamp = [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('');
  const random = crypto.randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase();
  return `MIO-${stamp}-${random}`;
}
function clean(value, max = 200) {
  return String(value ?? '').trim().slice(0, max);
}
async function requireAdmin(request, env) {
  const supplied = request.headers.get('x-admin-password') || '';
  const expected = env.ADMIN_PASSWORD || '';
  if (!expected || supplied.length !== expected.length) return false;
  const a = new TextEncoder().encode(supplied);
  const b = new TextEncoder().encode(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
async function api(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/api/health' && request.method === 'GET') {
    return json({ ok: true, service: 'MIO ticket system' });
  }
  if (url.pathname === '/api/orders' && request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400); }
    const customerName = clean(body.customerName, 100);
    const phone = clean(body.phone, 20).replace(/[\s.-]/g, '');
    const branch = clean(body.branch, 100);
    const visitDate = clean(body.visitDate, 10);
    const children = Number(body.children);
    const adults = Math.max(0, Math.min(20, Number(body.adults) || 0));
    const note = clean(body.note, 500);
    if (customerName.length < 2) return json({ error: 'Vui lòng nhập họ tên hợp lệ.' }, 400);
    if (!/^0\d{9}$/.test(phone)) return json({ error: 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.' }, 400);
    if (!BRANCHES.includes(branch)) return json({ error: 'Vui lòng chọn chi nhánh.' }, 400);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate) || visitDate < new Date().toISOString().slice(0,10)) return json({ error: 'Ngày đến không hợp lệ.' }, 400);
    if (!Number.isInteger(children) || children < 1 || children > 30) return json({ error: 'Số lượng trẻ em từ 1 đến 30 bé.' }, 400);
    const orderCode = makeCode();
    const total = children * TICKET_PRICE;
    try {
      await env.DB.prepare(`INSERT INTO orders (order_code, customer_name, phone, branch, visit_date, children_count, adults_count, note, total_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(orderCode, customerName, phone, branch, visitDate, children, adults, note, total).run();
      return json({ ok: true, orderCode, totalAmount: total, message: 'Đã nhận đăng ký. Vui lòng lưu lại mã đơn.' }, 201);
    } catch (e) {
      return json({ error: 'Chưa lưu được đơn hàng. Vui lòng thử lại sau.' }, 500);
    }
  }
  if (url.pathname.startsWith('/api/admin/')) {
    if (!(await requireAdmin(request, env))) return json({ error: 'Mật khẩu quản trị không đúng hoặc chưa được cấu hình.' }, 401);
    if (url.pathname === '/api/admin/orders' && request.method === 'GET') {
      const status = url.searchParams.get('status') || 'all';
      const q = clean(url.searchParams.get('q'), 100);
      let sql = 'SELECT * FROM orders WHERE 1=1';
      const args = [];
      if (STATUSES.includes(status)) { sql += ' AND status = ?'; args.push(status); }
      if (q) { sql += ' AND (order_code LIKE ? OR customer_name LIKE ? OR phone LIKE ?)'; args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
      sql += ' ORDER BY created_at DESC LIMIT 300';
      const result = await env.DB.prepare(sql).bind(...args).all();
      return json({ orders: result.results || [] });
    }
    const match = url.pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
    if (match && request.method === 'PATCH') {
      let body;
      try { body = await request.json(); } catch { return json({ error: 'Dữ liệu không hợp lệ.' }, 400); }
      if (!STATUSES.includes(body.status)) return json({ error: 'Trạng thái không hợp lệ.' }, 400);
      const result = await env.DB.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(body.status, Number(match[1])).run();
      if (!result.meta?.changes) return json({ error: 'Không tìm thấy đơn hàng.' }, 404);
      return json({ ok: true });
    }
    return json({ error: 'Không tìm thấy chức năng quản trị.' }, 404);
  }
  return null;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const response = await api(request, env);
      return response || json({ error: 'Not found' }, 404);
    }
    return env.ASSETS.fetch(request);
  }
};
