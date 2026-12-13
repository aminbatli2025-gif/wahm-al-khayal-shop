const express=require('express');
const fs=require('fs');
const path=require('path');
const crypto=require('crypto');
const app=express();
const PORT=process.env.PORT||3000;
const ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||'change-me-now';
const DATA=path.join(__dirname,'data');
const productsFile=path.join(DATA,'products.json');
const ordersFile=path.join(DATA,'orders.json');

app.use(express.json({limit:'1mb'}));
app.use(express.urlencoded({extended:true}));
app.use(express.static(path.join(__dirname,'public')));

const readJson=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const writeJson=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2),'utf8');

app.get('/api/products',(req,res)=>res.json(readJson(productsFile)));

const shippingRates={
  "الجزائر":[590,450],"البليدة":[700,550],"قسنطينة":[700,550],"برج بوعريريج":[800,650],"الشلف":[800,650],"أم البواقي":[800,650],"باتنة":[800,650],"بجاية":[800,650],"البويرة":[800,650],"تلمسان":[800,650],"تيزي وزو":[800,650],"جيجل":[800,650],"سطيف":[800,650],"سكيكدة":[800,650],"سيدي بلعباس":[800,650],"عنابة":[800,650],"قالمة":[800,650],"المدية":[800,650],"مستغانم":[800,650],"معسكر":[800,650],"وهران":[800,650],"بومرداس":[800,650],"تيبازة":[800,650],"ميلة":[800,650],"عين الدفلى":[800,650],"غليزان":[800,650],"تيارت":[900,750],"سعيدة":[900,750],"الطارف":[900,750],"تيسمسيلت":[900,750],"خنشلة":[900,750],"سوق أهراس":[900,750],"عين تموشنت":[900,750],"الأغواط":[1150,950],"بسكرة":[1150,950],"تبسة":[1150,950],"الجلفة":[1150,950],"ورقلة":[1150,950],"الوادي":[1150,950],"غرداية":[1150,950],"أولاد جلال":[1150,950],"تقرت":[1150,950],"المغير":[1150,950],"المنيعة":[1150,950],"أدرار":[1650,1450],"بشار":[1650,1450],"تمنراست":[1650,1450],"البيض":[1650,1450],"إليزي":[1650,1450],"تندوف":[1650,1450],"النعامة":[1650,1450],"تيميمون":[1650,1450],"برج باجي مختار":[1650,1450],"بني عباس":[1650,1450],"عين صالح":[1650,1450],"عين قزام":[1650,1450],"جانت":[1650,1450]
};

app.get('/api/shipping',(req,res)=>res.json(shippingRates));

app.post('/api/orders',(req,res)=>{
  const b=req.body||{};
  if(!b.customer?.name || !b.customer?.phone || !b.customer?.wilaya || !Array.isArray(b.items) || !b.items.length)
    return res.status(400).json({error:'بيانات الطلب ناقصة'});
  const delivery=b.customer.delivery==='desk'?'desk':'home';
  const rates=shippingRates[String(b.customer.wilaya).trim()];
  if(!rates) return res.status(400).json({error:'ولاية التوصيل غير متاحة في جدول Yalidine الحالي'});
  const products=readJson(productsFile);
  const items=b.items.map(i=>{
    const p=products.find(x=>x.id===i.id);
    if(!p) throw new Error('منتج غير موجود');
    return {id:p.id,name:p.name,price:p.price,qty:Math.max(1,Number(i.qty)||1)};
  });
  const hasPack=items.some(i=>i.id==='pack');
  const count=items.reduce((s,i)=>s+(i.id==='pack'?0:i.qty),0);
  let subtotal=items.reduce((s,i)=>s+i.price*i.qty,0);
  if(!hasPack && count===2) subtotal=2000;
  if(!hasPack && count===3) subtotal=2250;
  const shipping=delivery==='desk'?rates[1]:rates[0];
  const total=subtotal+shipping;
  const orders=readJson(ordersFile);
  const order={id:'WK-'+Date.now().toString(36).toUpperCase(),createdAt:new Date().toISOString(),status:'جديد',
    customer:{name:String(b.customer.name).trim(),phone:String(b.customer.phone).trim(),wilaya:String(b.customer.wilaya).trim(),
      delivery:delivery==='home'?'توصيل للمنزل':'مكتب Yalidine',address:delivery==='home'?String(b.customer.address||'').trim():'',note:String(b.customer.note||'').trim()},
    items,subtotal,shipping,shippingType:delivery,total};
  orders.unshift(order); writeJson(ordersFile,orders);
  res.status(201).json({ok:true,order});
});

function admin(req,res,next){
  const token=req.headers['x-admin-password']||req.query.password;
  if(token!==ADMIN_PASSWORD) return res.status(401).json({error:'غير مصرح'});
  next();
}
app.get('/api/admin/orders',admin,(req,res)=>res.json(readJson(ordersFile)));
app.patch('/api/admin/orders/:id',admin,(req,res)=>{
  const orders=readJson(ordersFile); const o=orders.find(x=>x.id===req.params.id);
  if(!o) return res.status(404).json({error:'الطلب غير موجود'});
  if(req.body.status) o.status=String(req.body.status);
  writeJson(ordersFile,orders); res.json(o);
});
app.get('/admin',(req,res)=>res.sendFile(path.join(__dirname,'public','admin.html')));

app.listen(PORT,()=>console.log(`Wahm Al Khayal shop running on http://localhost:${PORT}`));
