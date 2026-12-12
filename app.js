const form=document.querySelector('#orderForm');
const childrenInput=form.elements.children;
const total=document.querySelector('#total');
const message=document.querySelector('#formMessage');
const submit=document.querySelector('#submitBtn');
const today=new Date();
const localDate=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
form.elements.visitDate.min=localDate;
document.querySelector('#year').textContent=new Date().getFullYear();
function money(n){return new Intl.NumberFormat('vi-VN').format(n)+'đ'}
function updateTotal(){const n=Math.max(0,Number(childrenInput.value)||0);total.textContent=money(n*60000)}
childrenInput.addEventListener('input',updateTotal);
form.addEventListener('submit',async e=>{
 e.preventDefault();message.textContent='';message.className='message';
 const data=Object.fromEntries(new FormData(form).entries());data.children=Number(data.children);data.adults=Number(data.adults||0);
 submit.disabled=true;submit.textContent='Đang gửi đăng ký…';
 try{const r=await fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});const out=await r.json();if(!r.ok)throw new Error(out.error||'Không gửi được đơn.');
 message.className='message success';message.innerHTML=`Đăng ký thành công! Mã đơn của bạn: <strong>${out.orderCode}</strong><br>Tổng tiền dự kiến: <strong>${money(out.totalAmount)}</strong>. Vui lòng lưu mã đơn và chờ nhân viên xác nhận.`;form.reset();form.elements.visitDate.min=localDate;form.elements.children.value=1;form.elements.adults.value=1;updateTotal();
 }catch(err){message.textContent=err.message;}finally{submit.disabled=false;submit.textContent='Gửi đăng ký mua vé';}
});
