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

// Helper: Reads products directly from your products.json
const readProducts = () => JSON.parse(fs.readFileSync(productsFile, 'utf8'));

// Helper: Reads & saves orders in Netlify Blobs (falls back to local file if running on your PC)
async function getOrders() {
  try {
    const store = getStore('shop-data');
    const data = await store.get('orders', { type: 'json' });
    if (data) return data;
  } catch (e) {}
  return JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
}

async function saveOrders(orders) {
  try {
    const store = getStore('shop-data');
    await store.setJSON('orders', orders);
  } catch (e) {
    fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2), 'utf8');
  }
}

app.get('/api/products', (req, res) => res.json(readProducts()));

const shippingRates = {
  "الجزائر":, "البليدة":, "قسنطينة":, "برج بوعريريج":, "الشلف":, "أم البواقي":, "باتنة":, "بجاية":, "البويرة":, "تلمسان":, "تيزي وزو":, "جيجل":, "سطيف":, "سكيكدة":, "سيدي بلعباس":, "عنابة":, "قالمة":, "المدية":, "مستغانم":, "معسكر":, "وهران":, "بومرداس":, "تيبازة":, "ميلة":, "عين الدفلى":, "غليزان":, "تيارت":, "سعيدة":, "الطارف":, "تيسمسيلت":, "خنشلة":, "سوق أهراس":, "عين تموشنت":, "الأغواط":, "بسكرة":, "تبسة":, "الجلفة":, "ورقلة":, "الوادي":, "غرداية":, "أولاد جلال":, "تقرت":, "المغير":, "المنيعة":, "أدرار":, "بشار":, "تمنراست":, "البيض":, "إليزي":, "تندوف":, "النعامة":, "تيميمون":, "برج باجي مختار":, "بني عباس":, "عين صالح":, "عين قزام":, "جانت": [1650, 1450]
};

app.get('/api/shipping', (req, res) => res.json(shippingRates));

app.post('/api/orders', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.customer?.name || !b.customer?.phone || !b.customer?.wilaya || !Array.isArray(b.items) || !b.items.length)
      return res.status(400).json({ error: 'بيانات الطلب ناقصة' });

    const delivery = b.customer.delivery === 'desk' ? 'desk' : 'home';
    const rates = shippingRates[String(b.customer.wilaya).trim()];
    if (!rates) return res.status(400).json({ error: 'ولاية التوصيل غير متاحة في جدول Yalidine الحالي' });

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
        wilaya: String(b.customer.wilaya).trim(),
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
