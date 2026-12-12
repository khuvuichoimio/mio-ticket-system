function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
function clean(value, max = 500) { return String(value ?? '').trim().slice(0, max); }
function makeCode() {
  const d = new Date();
  const day = `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  return `MIO-${day}-${crypto.randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase()}`;
}
async function handleApi(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/api/health' && request.method === 'GET') return json({ok:true, service:'mio-booking'});
  if (url.pathname !== '/api/orders' || request.method !== 'POST') return json({error:'Không tìm thấy chức năng.'},404);
  if (!env.DB) return json({error:'Database chưa được kết nối với Worker.'},500);
  let body;
  try { body = await request.json(); } catch { return json({error:'Dữ liệu gửi lên không hợp lệ.'},400); }
  const name = clean(body.name,100);
  const phone = clean(body.phone,30);
  const service = clean(body.service,100);
  const visitDate = clean(body.visitDate,10);
  const kids = Number(body.kids);
  const adults = Number(body.adults);
  const note = clean(body.note,1000);
  if (name.length < 2) return json({error:'Vui lòng nhập họ tên phụ huynh.'},400);
  if (!/^[0-9+().\s-]{8,20}$/.test(phone)) return json({error:'Vui lòng kiểm tra số điện thoại.'},400);
  if (!service) return json({error:'Vui lòng chọn nhu cầu.'},400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) return json({error:'Vui lòng chọn ngày dự kiến.'},400);
  if (!Number.isInteger(kids) || kids < 1 || kids > 100) return json({error:'Số lượng trẻ em phải từ 1 đến 100.'},400);
  if (!Number.isInteger(adults) || adults < 0 || adults > 100) return json({error:'Số người lớn không hợp lệ.'},400);
  const id = crypto.randomUUID();
  const code = makeCode();
  const createdAt = new Date().toISOString();
  try {
    await env.DB.prepare(`INSERT INTO orders (id, code, name, phone, service, visit_date, kids, adults, note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`)
      .bind(id, code, name, phone, service, visitDate, kids, adults, note, createdAt).run();
    return json({ok:true, id, code, message:'Đã lưu yêu cầu.'},201);
  } catch (err) {
    return json({error:'Không lưu được đơn hàng. Vui lòng thử lại hoặc liên hệ Mi-Ô.'},500);
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env);
    return env.ASSETS.fetch(request);
  }
};
