let pw=sessionStorage.getItem('wk-admin')||'';
function login(){pw=document.getElementById('password').value;sessionStorage.setItem('wk-admin',pw);loadOrders()}
function logout(){sessionStorage.removeItem('wk-admin');location.reload()}
async function loadOrders(){
 const r=await fetch('/api/admin/orders?password='+encodeURIComponent(pw));
 if(r.status===401){document.getElementById('login').hidden=false;document.getElementById('dashboard').hidden=true;return}
 document.getElementById('login').hidden=true;document.getElementById('dashboard').hidden=false;
 const orders=await r.json();render(orders)
}
function render(orders){
 document.getElementById('all').textContent=orders.length;
 document.getElementById('new').textContent=orders.filter(o=>o.status==='جديد').length;
 document.getElementById('sales').textContent=new Intl.NumberFormat('ar-DZ').format(orders.reduce((s,o)=>s+o.total,0))+' دج';
 document.getElementById('rows').innerHTML=orders.map(o=>`<tr><td><b>${o.id}</b></td><td><b>${esc(o.customer.name)}</b><br>${esc(o.customer.phone)}<br>${esc(o.customer.wilaya)}<br>${o.customer.address?esc(o.customer.address):''}</td><td class="items">${o.items.map(i=>`${esc(i.name)} × ${i.qty}`).join('<br>')}</td><td><b>${new Intl.NumberFormat('ar-DZ').format(o.subtotal||o.total)} دج</b><br><small>شحن: ${new Intl.NumberFormat('ar-DZ').format(o.shipping||0)} دج</small><br><strong>الإجمالي: ${new Intl.NumberFormat('ar-DZ').format(o.total)} دج</strong></td><td>${o.customer.delivery}<br>${o.customer.note?esc(o.customer.note):''}</td><td><select class="status" onchange="setStatus('${o.id}',this.value)"><option ${o.status==='جديد'?'selected':''}>جديد</option><option ${o.status==='قيد التأكيد'?'selected':''}>قيد التأكيد</option><option ${o.status==='مؤكد'?'selected':''}>مؤكد</option><option ${o.status==='مشحون'?'selected':''}>مشحون</option><option ${o.status==='مكتمل'?'selected':''}>مكتمل</option><option ${o.status==='ملغى'?'selected':''}>ملغى</option></select></td><td>${new Date(o.createdAt).toLocaleString('ar-DZ')}</td></tr>`).join('')
}
async function setStatus(id,status){await fetch('/api/admin/orders/'+id,{method:'PATCH',headers:{'Content-Type':'application/json','x-admin-password':pw},body:JSON.stringify({status})});loadOrders()}
function esc(s){return String(s||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]))}
if(pw)loadOrders();
