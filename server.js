const express = require('express');
const fs = require('fs');
const path = require('path');
const { getStore } = require('@netlify/blobs');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me-now';
const DATA = path.join(__dirname, 'data');
const productsFile = path.join(DATA, 'products.json');
const ordersFile = path.join(DATA, 'orders.json');

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const productsData = require('./data/products.json');
const readProducts = () => productsData;

function getBlobStore() {
  return getStore({
    name: 'shop-data',
    siteID: process.env.NETLIFY_SITE_ID,
    token: process.env.NETLIFY_AUTH_TOKEN
  });
}

async function getOrders() {
  if (process.env.NETLIFY_SITE_ID && process.env.NETLIFY_AUTH_TOKEN) {
    const store = getBlobStore();
    const data = await store.get('orders', { type: 'json' });
    return data || require('./data/orders.json');
  }
  return require('./data/orders.json');
}

async function saveOrders(orders) {
  if (process.env.NETLIFY_SITE_ID && process.env.NETLIFY_AUTH_TOKEN) {
    const store = getBlobStore();
    await store.setJSON('orders', orders);
    return;
  }
  fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2), 'utf8');
}

app.get('/api/products', (req, res) => res.json(readProducts()));

const shippingRates = {
  "المسيلة":[0,0],"المسيلة (توصيل باطل)":[0,0],"الجزائر":[590,450],"البليدة":[700,550],"قسنطينة":[700,550],"برج بوعريريج":[800,650],"الشلف":[800,650],"أم البواقي":[800,650],"باتنة":[800,650],"بجاية":[800,650],"البويرة":[800,650],"تلمسان":[800,650],"تيزي وزو":[800,650],"جيجل":[800,650],"سطيف":[800,650],"سكيكدة":[800,650],"سيدي بلعباس":[800,650],"عنابة":[800,650],"قالمة":[800,650],"المدية":[800,650],"مستغانم":[800,650],"معسكر":[800,650],"وهران":[800,650],"بومرداس":[800,650],"تيبازة":[800,650],"ميلة":[800,650],"عين الدفلى":[800,650],"غليزان":[800,650],"تيارت":[900,750],"سعيدة":[900,750],"الطارف":[900,750],"تيسمسيلت":[900,750],"خنشلة":[900,750],"سوق أهراس":[900,750],"عين تموشنت":[900,750],"الأغواط":[1150,950],"بسكرة":[1150,950],"تبسة":[1150,950],"الجلفة":[1150,950],"ورقلة":[1150,950],"الوادي":[1150,950],"غرداية":[1150,950],"أولاد جلال":[1150,950],"تقرت":[1150,950],"المغير":[1150,950],"المنيعة":[1150,950],"أدرار":[1650,1450],"بشار":[1650,1450],"تمنراست":[1650,1450],"البيض":[1650,1450],"إليزي":[1650,1450],"تندوف":[1650,1450],"النعامة":[1650,1450],"تيميمون":[1650,1450],"برج باجي مختار":[1650,1450],"بني عباس":[1650,1450],"عين صالح":[1650,1450],"عين قزام":[1650,1450],"جانت":[1650,1450]
};

app.get('/api/shipping', (req, res) => {
  const publicRates = { ...shippingRates };
  delete publicRates["المسيلة"];
  res.json(publicRates);
});

app.post('/api/orders', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.customer?.name || !b.customer?.phone || !b.customer?.wilaya || !Array.isArray(b.items) || !b.items.length)
      return res.status(400).json({ error: 'بيانات الطلب ناقصة' });

    const delivery = b.customer.delivery === 'desk' ? 'desk' : 'home';
    const rawWilaya = String(b.customer.wilaya).trim();
    const rates = shippingRates[rawWilaya];
    if (!rates) return res.status(400).json({ error: 'ولاية التوصيل غير متاحة في جدول Yalidine الحالي' });

    const cleanWilaya = rawWilaya === 'المسيلة (توصيل باطل)' ? 'المسيلة' : rawWilaya;

    const products = readProducts();
    const items = b.items.map(i => {
      const p = products.find(x => x.id === i.id);
      if (!p) throw new Error('منتج غير موجود');
      return { id: p.id, name: p.name, price: p.price, qty: Math.max(1, Number(i.qty) || 1) };
    });

    const hasPack = items.some(i => i.id === 'pack');
    const count = items.reduce((s, i) => s + (i.id === 'pack' ? 0 : i.qty), 0);
    let subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    if (!hasPack && count === 2) subtotal = 2000;
    if (!hasPack && count === 3) subtotal = 2250;

    const shipping = delivery === 'desk' ? rates[1] : rates[0];
    const total = subtotal + shipping;

    const orders = await getOrders();
    const order = {
      id: 'WK-' + Date.now().toString(36).toUpperCase(),
      createdAt: new Date().toISOString(),
      status: 'جديد',
      customer: {
        name: String(b.customer.name).trim(),
        phone: String(b.customer.phone).trim(),
        wilaya: cleanWilaya,
        delivery: delivery === 'home' ? 'توصيل للمنزل' : 'مكتب Yalidine',
        address: delivery === 'home' ? String(b.customer.address || '').trim() : '',
        note: String(b.customer.note || '').trim()
      },
      items,
      subtotal,
      shipping,
      shippingType: delivery,
      total
    };

    orders.unshift(order);
    await saveOrders(orders);
    res.status(201).json({ ok: true, order });
  } catch (err) {
    res.status(400).json({ error: err.message || 'حدث خطأ' });
  }
});

function admin(req, res, next) {
  const token = req.headers['x-admin-password'] || req.query.password;
  if (token !== ADMIN_PASSWORD) return res.status(401).json({ error: 'غير مصرح' });
  next();
}

app.get('/api/admin/orders', admin, async (req, res) => {
  res.json(await getOrders());
});

app.patch('/api/admin/orders/:id', admin, async (req, res) => {
  const orders = await getOrders();
  const o = orders.find(x => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'الطلب غير موجود' });
  if (req.body.status) o.status = String(req.body.status);
  await saveOrders(orders);
  res.json(o);
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

if (require.main === module) {
  app.listen(PORT, () => console.log(`Wahm Al Khayal shop running on http://localhost:${PORT}`));
}

module.exports = app;
