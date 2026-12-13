let products=[],cart=JSON.parse(localStorage.getItem('wk-cart')||'[]');
const $=s=>document.querySelector(s);
const money=n=>new Intl.NumberFormat('ar-DZ').format(n)+' دج';

const shippingRates={
  "الجزائر":[590,450],"البليدة":[700,550],"قسنطينة":[700,550],"برج بوعريريج":[800,650],"الشلف":[800,650],"أم البواقي":[800,650],"باتنة":[800,650],"بجاية":[800,650],"البويرة":[800,650],"تلمسان":[800,650],"تيزي وزو":[800,650],"جيجل":[800,650],"سطيف":[800,650],"سكيكدة":[800,650],"سيدي بلعباس":[800,650],"عنابة":[800,650],"قالمة":[800,650],"المدية":[800,650],"مستغانم":[800,650],"معسكر":[800,650],"وهران":[800,650],"بومرداس":[800,650],"تيبازة":[800,650],"ميلة":[800,650],"عين الدفلى":[800,650],"غليزان":[800,650],"تيارت":[900,750],"سعيدة":[900,750],"الطارف":[900,750],"تيسمسيلت":[900,750],"خنشلة":[900,750],"سوق أهراس":[900,750],"عين تموشنت":[900,750],"الأغواط":[1150,950],"بسكرة":[1150,950],"تبسة":[1150,950],"الجلفة":[1150,950],"ورقلة":[1150,950],"الوادي":[1150,950],"غرداية":[1150,950],"أولاد جلال":[1150,950],"تقرت":[1150,950],"المغير":[1150,950],"المنيعة":[1150,950],"أدرار":[1650,1450],"بشار":[1650,1450],"تمنراست":[1650,1450],"البيض":[1650,1450],"إليزي":[1650,1450],"تندوف":[1650,1450],"النعامة":[1650,1450],"تيميمون":[1650,1450],"برج باجي مختار":[1650,1450],"بني عباس":[1650,1450],"عين صالح":[1650,1450],"عين قزام":[1650,1450],"جانت":[1650,1450]
};

function cartProductsTotal(){
  const hasPack=cart.some(i=>i.id==='pack');
  const count=cart.reduce((s,i)=>s+(i.id==='pack'?0:i.qty),0);
  if(!hasPack && count===2)return 2000;
  if(!hasPack && count===3)return 2250;
  return cart.reduce((s,i)=>s+(products.find(p=>p.id===i.id).price*i.qty),0);
}
function shippingCost(wilaya,delivery){
  const r=shippingRates[wilaya];
  if(!r)return 0;
  return delivery==='desk'?r[1]:r[0];
}
async function init(){
  products=await fetch('/api/products').then(r=>r.json());
  renderProducts();renderCart();
  const delivery=$('#delivery');
  if(delivery) delivery.onchange=updateCheckoutFields;
  const wilaya=$('#wilaya');
  if(wilaya){
    wilaya.innerHTML='<option value="">اختر الولاية</option>'+Object.keys(shippingRates).map(x=>`<option value="${x}">${x}</option>`).join('');
    wilaya.onchange=updateCheckoutSummary;
  }
}
function renderProducts(){
  $('#products').innerHTML=products.map(p=>`
  <article class="product">
    <div class="product-media ${p.type==='pack'?'pack':''}">
      <img src="${p.image}" alt="${p.name}">
      <span class="tag">${p.type==='pack'?'عرض خاص':'50 ml'}</span>
    </div>
    <div class="product-info">
      <span class="sub">${p.subtitle}</span><h3>${p.name}</h3>
      <p>${p.description}</p>
      <div class="notes">${Object.values(p.notes).flat().slice(0,5).map(n=>`<span class="note">${n}</span>`).join('')}</div>
      <div class="price-row"><span class="price">${money(p.price)}</span><button class="add" onclick="addToCart('${p.id}')">أضف للسلة</button></div>
    </div>
  </article>`).join('');
}
function addToCart(id){const x=cart.find(i=>i.id===id);if(x)x.qty++;else cart.push({id,qty:1});save();renderCart();openCart();toast('تمت إضافة العطر إلى السلة')}
function save(){localStorage.setItem('wk-cart',JSON.stringify(cart))}
function renderCart(){
  $('#cartCount').textContent=cart.reduce((s,i)=>s+i.qty,0);
  if(!cart.length){$('#cartItems').innerHTML='<div style="text-align:center;padding:70px 10px;color:#888">السلة فارغة<br><br>اختر عطرك المفضل من المجموعة.</div>';$('#cartTotal').textContent='0 دج';return}
  let total=cartProductsTotal();
  $('#cartItems').innerHTML=cart.map(i=>{const p=products.find(x=>x.id===i.id);const t=p.price*i.qty;return `<div class="cart-item"><img src="${p.image}" alt=""><div><h4>${p.name}</h4><small>${money(p.price)}</small><div class="qty"><button onclick="changeQty('${p.id}',-1)">−</button><span>${i.qty}</span><button onclick="changeQty('${p.id}',1)">+</button></div></div><b>${money(t)}</b></div>`}).join('');
  $('#cartTotal').textContent=money(total);
}
function changeQty(id,d){const i=cart.find(x=>x.id===id);i.qty+=d;if(i.qty<=0)cart=cart.filter(x=>x.id!==id);save();renderCart()}
function openCart(){$('#cartDrawer').classList.add('open');$('#overlay').classList.add('show')}
function closeCart(){$('#cartDrawer').classList.remove('open');$('#overlay').classList.remove('show')}
$('#openCart').onclick=openCart;$('#closeCart').onclick=closeCart;$('#overlay').onclick=()=>{closeCart();closeCheckout()};
function closeCheckout(){$('#checkoutModal').classList.remove('show')}
$('#closeCheckout').onclick=closeCheckout;
$('#checkoutBtn').onclick=()=>{
  if(!cart.length)return toast('السلة فارغة');
  updateCheckoutSummary();closeCart();$('#checkoutModal').classList.add('show');
};
function updateCheckoutFields(){
  const desk=$('#delivery').value==='desk';
  $('#addressField').style.display=desk?'none':'block';
  $('#deskNotice').style.display=desk?'block':'none';
  updateCheckoutSummary();
}
function updateCheckoutSummary(){
  if(!$('#checkoutSummary'))return;
  const wilaya=$('#wilaya')?.value||'';
  const delivery=$('#delivery')?.value||'home';
  const subtotal=cartProductsTotal();
  const ship=shippingCost(wilaya,delivery);
  const shippingText=wilaya?(money(ship)+' '+(delivery==='desk'?'— مكتب Yalidine':'— إلى المنزل')):'اختر الولاية لمعرفة التوصيل';
  $('#checkoutSummary').innerHTML=`<b>ملخص الطلب</b><br>${cart.map(i=>`${products.find(p=>p.id===i.id).name} × ${i.qty}`).join('<br>')}<hr><div class="sumline"><span>المنتجات</span><strong>${money(subtotal)}</strong></div><div class="sumline"><span>التوصيل</span><strong>${shippingText}</strong></div><div class="sumline grand"><span>الإجمالي</span><strong>${wilaya?money(subtotal+ship):'—'}</strong></div>`;
}
$('#orderForm').onsubmit=async e=>{
  e.preventDefault();if(!cart.length)return;
  const f=new FormData(e.target);const wilaya=f.get('wilaya');const delivery=f.get('delivery');
  if(!wilaya)return toast('اختر الولاية أولاً');
  const payload={customer:{name:f.get('name'),phone:f.get('phone'),wilaya,delivery,address:f.get('address'),note:f.get('note')},items:cart};
  const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await r.json();
  if(!r.ok)return toast(data.error||'حدث خطأ');
  cart=[];save();renderCart();closeCheckout();toast(`تم تسجيل طلبك ${data.order.id} ✓`);e.target.reset();updateCheckoutFields();updateCheckoutSummary();
};
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800)}
init();
