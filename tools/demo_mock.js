// DEMO MODE: an in-browser stand-in for Supabase so the real app runs with sample data. Nothing is saved anywhere.
(function () {
  const NOW = Date.now(), DAY = 86400000, iso = t => new Date(t).toISOString();
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const T = { items: [], sales: [], sale_items: [], customers: [], udhaar_payments: [], udhaar_old: [], purchases: [], purchase_lines: [], stock_movements: [], expenses: [], old_daily_sales: [], staff: [] };
  const seq = {}; const nextId = t => (seq[t] = (seq[t] || 0) + 1);
  let billSeq = 1000, reason = null;
  const ME = 'demo@shop.demo';
  T.staff.push({ email: ME, role: 'owner', added_at: iso(NOW - 90 * DAY) }, { email: 'counter@shop.demo', role: 'staff', added_at: iso(NOW - 60 * DAY) });
  // ---- sample stock ----
  const lines = [
    ['Men', 'Shirt', 'PETER ENGLAND', ['M', 'L', 'XL'], ['WHITE', 'BLUE'], 899], ['Men', 'Jeans', 'LEVIS', ['30', '32', '34'], ['DARK BLUE'], 1799], ['Men', 'T-Shirt', 'US POLO', ['M', 'L', 'XL'], ['BLACK', 'NAVY'], 699],
    ['Men', 'Kurta', 'MANYAVAR', ['M', 'L'], ['CREAM'], 1499], ['Women', 'Kurti', 'BIBA', ['S', 'M', 'L'], ['PINK', 'YELLOW'], 999], ['Women', 'Saree', 'KANCHIPURAM', ['FREE'], ['RED', 'GREEN'], 2499],
    ['Women', 'Leggings', 'GO COLORS', ['M', 'L'], ['BLACK', 'WHITE'], 399], ['Women', 'Top', 'ONLY', ['S', 'M'], ['WHITE'], 799], ['Kids', 'Frock', 'BABYHUG', ['2-3Y', '4-5Y'], ['PINK'], 549],
    ['Kids', 'Jeans', 'GINI & JONY', ['6-7Y', '8-9Y'], ['BLUE'], 699], ['Kids', 'T-Shirt', 'MINI KLUB', ['4-5Y', '6-7Y'], ['YELLOW', 'RED'], 349], ['Men', 'Undergarment', 'JOCKEY', ['S', 'M', 'L', 'XL'], ['BLACK'], 299]];
  let bc = 8901000;
  lines.forEach(([cat, type, brand, sizes, colors, price]) => sizes.forEach(size => colors.forEach(color => {
    const id = nextId('items'), stock = Math.floor(rnd() * 14);
    T.items.push({ id, barcode: String(bc += 7), name: brand + ' ' + type, brand, type, category: cat, size, color, price, stock, note: null, reorder_level: 3,
      last_sold_at: null, last_received_at: iso(NOW - Math.floor(rnd() * 120) * DAY), created_at: iso(NOW - 120 * DAY), updated_at: iso(NOW - 2 * DAY) });
  })));
  const custs = [['Ramesh Patel', '9826011223'], ['Sunita Verma', '9000011111'], ['Arjun Singh', '9425077881'], ['Priya Sharma', '9131022334'], ['Meena Rathore', '9893044556']];
  custs.forEach(([name, phone], i) => T.customers.push({ id: nextId('customers'), name, phone, created_at: iso(NOW - (80 - i) * DAY) }));
  // ---- old notebook record (sample figures) ----
  for (let k = 400; k >= 40; k--) {
    const d = new Date(NOW - k * DAY), key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const off = rnd() < .05; T.old_daily_sales.push({ sale_date: key, status: off ? 'off' : 'open', amount: off ? null : Math.round((300 + rnd() * rnd() * 14000) / 10) * 10, note: null });
  }
  // ---- past bills ----
  for (let k = 0; k < 90; k++) {
    const t = NOW - Math.floor(rnd() * 35) * DAY - Math.floor(rnd() * 10) * 3600000;
    const its = []; const n = 1 + Math.floor(rnd() * 3);
    for (let j = 0; j < n; j++) { const it = pick(T.items); if (!its.some(x => x.it === it)) its.push({ it, qty: 1 + (rnd() < .2 ? 1 : 0) }); }
    const sub = its.reduce((a, x) => a + x.it.price * x.qty, 0), disc = rnd() < .3 ? Math.round(sub * .05 / 10) * 10 : 0, total = sub - disc;
    const c = rnd() < .45 ? pick(T.customers) : null;
    let cash = 0, upi = 0, ud = 0, mode;
    const r = rnd();
    if (c && r < .25) { ud = total; mode = 'Udhaar'; } else if (r < .55) { cash = total; mode = 'Cash'; } else { upi = total; mode = 'UPI'; }
    const sid = nextId('sales');
    T.sales.push({ id: sid, bill_no: 'INV-' + (++billSeq), customer: c ? c.name : 'Walk-in Customer', phone: c ? c.phone : null, customer_id: c ? c.id : null, subtotal: sub, discount: disc, total,
      pay_mode: mode, paid_cash: cash, paid_upi: upi, udhaar: ud, created_by: 'demo', created_at: iso(t), edited_at: null });
    its.forEach(x => { T.sale_items.push({ id: nextId('sale_items'), sale_id: sid, item_id: x.it.id, name: x.it.name, size: x.it.size, price: x.it.price, qty: x.qty });
      if (!x.it.last_sold_at || x.it.last_sold_at < iso(t)) x.it.last_sold_at = iso(t); });
  }
  T.sales.sort((a, b) => a.created_at < b.created_at ? -1 : 1).forEach((s, i) => s.bill_no = 'INV-' + (1001 + i)); billSeq = 1000 + T.sales.length;
  T.customers.slice(0, 2).forEach((c, i) => T.udhaar_payments.push({ id: nextId('udhaar_payments'), customer_id: c.id, amount: 500 + i * 300, mode: 'UPI', note: 'Part payment', by_email: ME, created_at: iso(NOW - 4 * DAY) }));
  // ---- purchases & expenses ----
  const p1 = { id: nextId('purchases'), supplier: 'SURAT TEXTILE HOUSE', bill_no: 'ST-2231', bill_date: iso(NOW - 9 * DAY).slice(0, 10), photo_path: null, status: 'committed', total_pcs: 24, by_email: ME, created_at: iso(NOW - 9 * DAY), committed_at: iso(NOW - 9 * DAY) };
  const p2 = { id: nextId('purchases'), supplier: 'INDORE GARMENTS', bill_no: 'IG-87', bill_date: iso(NOW - DAY).slice(0, 10), photo_path: null, status: 'draft', total_pcs: 0, by_email: ME, created_at: iso(NOW - DAY), committed_at: null };
  T.purchases.push(p1, p2);
  [['WOMEN', 'Kurti', 'Women', 'M', 'PINK', 999, 12], ['MEN', 'Shirt', 'Men', 'L', 'BLUE', 899, 12]].forEach(([b, ty, cat, sz, col, pr, q], i) =>
    T.purchase_lines.push({ id: nextId('purchase_lines'), purchase_id: p1.id, item_id: T.items[i * 3].id, brand: b, type: ty, category: cat, size: sz, color: col, price: pr, qty: q, barcode: null }));
  T.purchase_lines.push({ id: nextId('purchase_lines'), purchase_id: p2.id, item_id: null, brand: 'RAYMOND', type: 'Trouser', category: 'Men', size: '34', color: 'GREY', price: 1299, qty: 6, barcode: null });
  [[1, 'Tea & snacks', 240, 'Cash'], [3, 'Electricity', 1850, 'UPI'], [6, 'Transport', 600, 'Cash'], [15, 'Staff salary', 9000, 'Bank'], [25, 'Shop rent', 12000, 'Bank']].forEach(([d, cat, amt, mode]) =>
    T.expenses.push({ id: nextId('expenses'), spent_on: iso(NOW - d * DAY).slice(0, 10), category: cat, amount: amt, pay_mode: mode, note: null, created_by: 'demo', created_by_email: ME, created_at: iso(NOW - d * DAY) }));
  T.items.forEach(it => T.stock_movements.push({ id: nextId('stock_movements'), item_id: it.id, item_name: `${it.name} (${it.size})`, change: it.stock, stock_after: it.stock, reason: 'Opening stock', by_email: ME, created_at: it.created_at }));
  window.__DEMO_DB = T;

  // ---- helpers ----
  const clone = o => JSON.parse(JSON.stringify(o));
  const err = m => ({ data: null, error: { message: m } });
  function setStock(it, newStock) {
    const ch = newStock - it.stock; if (!ch) return;
    it.stock = newStock; it.updated_at = iso(Date.now());
    T.stock_movements.push({ id: nextId('stock_movements'), item_id: it.id, item_name: `${it.name} (${it.size || ''})`, change: ch, stock_after: newStock, reason: reason || 'Manual adjustment', by_email: ME, created_at: iso(Date.now()) });
  }
  function balances() {
    return T.customers.map(c => { const ss = T.sales.filter(s => s.customer_id === c.id);
      return { id: c.id, name: c.name, phone: c.phone, udhaar_given: ss.reduce((a, s) => a + Number(s.udhaar), 0) + T.udhaar_old.filter(o => o.customer_id === c.id).reduce((a, o) => a + Number(o.amount), 0), udhaar_paid: T.udhaar_payments.filter(p => p.customer_id === c.id).reduce((a, p) => a + Number(p.amount), 0),
        bills: ss.length, last_visit: ss.reduce((m, s) => !m || s.created_at > m ? s.created_at : m, null) }; });
  }
  function upsertCustomer(name, phone) {
    let c = T.customers.find(x => x.phone === phone);
    if (c) { if (name) c.name = name; } else { c = { id: nextId('customers'), name: name || 'Customer', phone, created_at: iso(Date.now()) }; T.customers.push(c); }
    return c.id;
  }
  function payParts(mode, total, pc, pu) {
    let cash = 0, upi = 0, ud = 0;
    if (mode === 'Cash') cash = total; else if (mode === 'UPI') upi = total; else if (mode === 'Udhaar') ud = total;
    else { cash = Math.round((pc || 0) * 100) / 100; upi = Math.round((pu || 0) * 100) / 100; if (cash + upi > total) throw new Error(`Cash + UPI (₹${cash + upi}) is more than the bill total (₹${total})`);
      ud = total - cash - upi; if (!ud && !upi) mode = 'Cash'; else if (!ud && !cash) mode = 'UPI'; else if (!cash && !upi) mode = 'Udhaar'; }
    return { mode, cash, upi, ud };
  }
  const RPC = {
    staff_role: () => 'owner',
    checkout(a) {
      if (!a.p_lines || !a.p_lines.length) throw new Error('Cart is empty');
      let sub = 0; for (const l of a.p_lines) { const it = T.items.find(i => i.id === Number(l.item_id)); if (!it) throw new Error('Item not found');
        if (it.stock < l.qty) throw new Error(`Only ${it.stock} pcs left of ${it.name} (${it.size})`); sub += it.price * l.qty; }
      const total = Math.max(sub - Math.max(a.p_discount || 0, 0), 0); const p = payParts(a.p_pay_mode, total, a.p_cash, a.p_upi);
      const phone = String(a.p_phone || '').replace(/\D/g, '').slice(-10) || null, name = (a.p_customer || '').trim() || null;
      if (p.ud > 0 && (!name || !phone)) throw new Error('Udhaar needs the customer name and mobile number');
      const cid = phone ? upsertCustomer(name, phone) : null;
      const s = { id: nextId('sales'), bill_no: 'INV-' + (++billSeq), customer: name || 'Walk-in Customer', phone, customer_id: cid, subtotal: sub, discount: Math.max(a.p_discount || 0, 0), total,
        pay_mode: p.mode, paid_cash: p.cash, paid_upi: p.upi, udhaar: p.ud, created_by: 'demo', created_at: iso(Date.now()), edited_at: null };
      T.sales.push(s); reason = 'Sale ' + s.bill_no;
      for (const l of a.p_lines) { const it = T.items.find(i => i.id === Number(l.item_id)); setStock(it, it.stock - l.qty); it.last_sold_at = iso(Date.now());
        T.sale_items.push({ id: nextId('sale_items'), sale_id: s.id, item_id: it.id, name: it.name, size: it.size, price: it.price, qty: Number(l.qty) }); }
      reason = null; return clone(s);
    },
    delete_bill(a) {
      const s = T.sales.find(x => x.id === Number(a.p_sale)); if (!s) throw new Error('Bill not found');
      reason = 'Bill ' + s.bill_no + ' deleted';
      T.sale_items.filter(l => l.sale_id === s.id && l.item_id).forEach(l => { const it = T.items.find(i => i.id === l.item_id); if (it) setStock(it, it.stock + l.qty); });
      T.sale_items = T.sale_items.filter(l => l.sale_id !== s.id); T.sales = T.sales.filter(x => x !== s); reason = null; return null;
    },
    edit_bill(a) {
      const s = T.sales.find(x => x.id === Number(a.p_sale)); if (!s) throw new Error('Bill not found');
      const old = T.sale_items.filter(l => l.sale_id === s.id), net = {};
      old.forEach(l => { net[l.item_id] = net[l.item_id] || { old: 0, nw: 0, price: l.price }; net[l.item_id].old += l.qty; });
      a.p_lines.forEach(l => { const id = Number(l.item_id); net[id] = net[id] || { old: 0, nw: 0, price: null }; net[id].nw += Number(l.qty); });
      let sub = 0;
      for (const [id, v] of Object.entries(net)) { const it = T.items.find(i => i.id === Number(id)); if (!it) throw new Error('Item not found');
        if (v.nw > v.old && it.stock < v.nw - v.old) throw new Error(`Only ${it.stock} more pcs left of ${it.name} (${it.size})`); if (v.nw) sub += (v.price ?? it.price) * v.nw; }
      const total = Math.max(sub - Math.max(a.p_discount || 0, 0), 0); const p = payParts(a.p_pay_mode, total, a.p_cash, a.p_upi);
      const phone = String(a.p_phone || '').replace(/\D/g, '').slice(-10) || null, name = (a.p_customer || '').trim() || null;
      if (p.ud > 0 && (!name || !phone)) throw new Error('Udhaar needs the customer name and mobile number');
      reason = 'Bill ' + s.bill_no + ' edited';
      for (const [id, v] of Object.entries(net)) { const it = T.items.find(i => i.id === Number(id)); setStock(it, it.stock - (v.nw - v.old)); }
      T.sale_items = T.sale_items.filter(l => l.sale_id !== s.id);
      for (const [id, v] of Object.entries(net)) if (v.nw) { const it = T.items.find(i => i.id === Number(id));
        T.sale_items.push({ id: nextId('sale_items'), sale_id: s.id, item_id: it.id, name: it.name, size: it.size, price: v.price ?? it.price, qty: v.nw }); }
      Object.assign(s, { customer: name || 'Walk-in Customer', phone, customer_id: phone ? upsertCustomer(name, phone) : null, subtotal: sub, discount: Math.max(a.p_discount || 0, 0), total,
        pay_mode: p.mode, paid_cash: p.cash, paid_upi: p.upi, udhaar: p.ud, edited_at: iso(Date.now()) });
      reason = null; return clone(s);
    },
    commit_purchase(a) {
      const p = T.purchases.find(x => x.id === Number(a.p_purchase)); if (!p) throw new Error('Purchase bill not found');
      if (p.status !== 'draft') throw new Error('This bill is already added to stock');
      reason = 'Purchase: ' + p.supplier + (p.bill_no ? ' #' + p.bill_no : ''); let pcs = 0; const U = v => String(v || '').trim().toUpperCase();
      T.purchase_lines.filter(l => l.purchase_id === p.id).sort((x, y) => x.id - y.id).forEach(l => {
        let it = l.barcode ? T.items.find(i => i.barcode === String(l.barcode).trim()) : null;
        if (!it) it = T.items.find(i => U(i.brand) === U(l.brand) && i.type === l.type && U(i.size) === U(l.size) && i.category === l.category && U(i.color) === U(l.color));
        if (!it) { it = { id: nextId('items'), barcode: (l.barcode || '').trim() || `SKU-P${p.id}-${l.id}`, name: U(l.brand) + ' ' + l.type, brand: U(l.brand), type: l.type, category: l.category, size: U(l.size),
            color: U(l.color) || null, price: Number(l.price), stock: 0, note: null, reorder_level: 0, last_sold_at: null, last_received_at: iso(Date.now()), created_at: iso(Date.now()), updated_at: iso(Date.now()) };
          T.items.push(it); setStock(it, Number(l.qty)); }
        else { it.price = Number(l.price); it.last_received_at = iso(Date.now()); setStock(it, it.stock + Number(l.qty)); }
        l.item_id = it.id; pcs += Number(l.qty);
      });
      if (!pcs) throw new Error('Add at least one line before adding to stock');
      Object.assign(p, { status: 'committed', committed_at: iso(Date.now()), total_pcs: pcs }); reason = null; return clone(p);
    }
  };
  // ---- query builder ----
  function Q(t) { this.t = t; this.f = []; this.ord = []; this.lim = null; this.rng = null; this.op = 'select'; this.one = 0; this.embed = false; this.cnt = false; this.ret = false; }
  Q.prototype.select = function (cols) { if (this.op === 'select') this.embed = /sale_items\(/.test(cols || ''); else this.ret = true; return this; };
  Q.prototype.eq = function (k, v) { this.f.push(r => String(r[k]) === String(v)); return this; };
  Q.prototype.gt = function (k, v) { this.f.push(r => Number(r[k]) > Number(v)); return this; };
  Q.prototype.in = function (k, vs) { this.f.push(r => vs.map(String).includes(String(r[k]))); return this; };
  Q.prototype.order = function (k, o) { this.ord.push([k, !(o && o.ascending === false), o && o.nullsFirst]); return this; };
  Q.prototype.limit = function (n) { this.lim = n; return this; };
  Q.prototype.range = function (a, b) { this.rng = [a, b]; return this; };
  Q.prototype.single = function () { this.one = 1; return this; };
  Q.prototype.maybeSingle = function () { this.one = 2; return this; };
  Q.prototype.insert = function (v) { this.op = 'insert'; this.payload = v; return this; };
  Q.prototype.update = function (v) { this.op = 'update'; this.payload = v; return this; };
  Q.prototype.upsert = function (v, o) { this.op = 'upsert'; this.payload = v; this.conflict = (o && o.onConflict) || 'id'; return this; };
  Q.prototype.delete = function (o) { this.op = 'delete'; this.cnt = !!(o && o.count); return this; };
  const DEF = { items: () => ({ note: null, reorder_level: 0, stock: 0, last_sold_at: null, last_received_at: iso(Date.now()), created_at: iso(Date.now()), updated_at: iso(Date.now()) }),
    purchases: () => ({ status: 'draft', total_pcs: 0, photo_path: null, by_email: ME, created_at: iso(Date.now()), committed_at: null }), purchase_lines: () => ({ item_id: null, barcode: null }),
    expenses: () => ({ created_by: 'demo', created_by_email: ME, created_at: iso(Date.now()), note: null }), udhaar_payments: () => ({ by_email: ME, created_at: iso(Date.now()), mode: 'Cash' }), udhaar_old: () => ({ by_email: ME, created_at: iso(Date.now()), note: null }),
    staff: () => ({ role: 'staff', added_at: iso(Date.now()) }) };
  Q.prototype.exec = function () {
    try {
      const m = r => this.f.every(fn => fn(r));
      if (this.op === 'select') {
        let d = this.t === 'customer_balances' ? balances() : (T[this.t] || []).filter(m);
        if (this.t === 'customer_balances') d = d.filter(m);
        if (this.ord.length) d = d.slice().sort((a, b) => { for (const [k, asc, nf] of this.ord) { const x = a[k], y = b[k]; if (x === y) continue;
          if (x == null) return nf ? -1 : 1; if (y == null) return nf ? 1 : -1; return (x < y ? -1 : 1) * (asc ? 1 : -1); } return 0; });
        if (this.rng) d = d.slice(this.rng[0], this.rng[1] + 1); if (this.lim != null) d = d.slice(0, this.lim);
        d = clone(d);
        if (this.embed) d.forEach(s => s.sale_items = clone(T.sale_items.filter(l => l.sale_id === s.id)));
        if (this.one) return { data: d[0] || null, error: (!d[0] && this.one === 1) ? { message: 'No rows' } : null };
        return { data: d, error: null };
      }
      if (this.op === 'insert') {
        const rows = (Array.isArray(this.payload) ? this.payload : [this.payload]).map(r => {
          const o = Object.assign({}, DEF[this.t] ? DEF[this.t]() : {}, clone(r)); if (this.t !== 'staff') o.id = nextId(this.t);
          if (this.t === 'items' && T.items.some(i => i.barcode === o.barcode)) throw new Error('duplicate key value violates unique constraint "items_barcode_key"');
          T[this.t].push(o); if (this.t === 'items' && o.stock) { const s = o.stock; o.stock = 0; reason = 'New item'; setStock(o, s); reason = null; } return o; });
        const d = clone(rows); return { data: this.one ? d[0] : d, error: null };
      }
      if (this.op === 'update') {
        const rows = (T[this.t] || []).filter(m);
        rows.forEach(r => { const p = clone(this.payload); if (this.t === 'items' && 'stock' in p) { const s = p.stock; delete p.stock; Object.assign(r, p); setStock(r, Number(s)); } else Object.assign(r, p); if (this.t === 'items') r.updated_at = iso(Date.now()); });
        return { data: this.ret ? clone(rows) : null, error: null };
      }
      if (this.op === 'upsert') {
        const k = this.conflict, out = []; (Array.isArray(this.payload) ? this.payload : [this.payload]).forEach(r => {
          const ex = T[this.t].find(x => String(x[k]) === String(r[k])); if (ex) out.push(ex);
          if (ex) { const p = clone(r); if (this.t === 'items' && 'stock' in p) { const s = p.stock; delete p.stock; Object.assign(ex, p); setStock(ex, Number(s)); } else Object.assign(ex, p); }
          else { const o = Object.assign({}, DEF[this.t] ? DEF[this.t]() : {}, clone(r)); if (this.t !== 'staff') o.id = nextId(this.t); T[this.t].push(o); out.push(o); }
        }); return { data: this.one ? clone(out[0]) : this.ret ? clone(out) : null, error: null };
      }
      if (this.op === 'delete') {
        const before = T[this.t].length; const gone = T[this.t].filter(m);
        if (this.t === 'purchases') T.purchase_lines = T.purchase_lines.filter(l => !gone.some(p => p.id === l.purchase_id));
        if (this.t === 'sales') T.sale_items = T.sale_items.filter(l => !gone.some(s => s.id === l.sale_id));
        T[this.t] = T[this.t].filter(r => !m(r)); return { data: null, error: null, count: before - T[this.t].length };
      }
    } catch (e) { return err(e.message); }
  };
  Q.prototype.then = function (a, b) { return Promise.resolve(this.exec()).then(a, b); };
  const files = {};
  const user = { id: 'demo', email: ME }, session = { user };
  let authCb = null;
  window.supabase = { createClient() { return {
    auth: { getSession: async () => ({ data: { session } }), signInWithPassword: async () => ({ data: { session }, error: null }), signUp: async () => ({ error: { message: 'Demo version: accounts are not created.' } }),
      resetPasswordForEmail: async () => ({ error: null }), signOut: async () => { location.reload(); return {}; },
      onAuthStateChange(cb) { authCb = cb; setTimeout(() => cb('SIGNED_IN', session), 0); return { data: { subscription: { unsubscribe() {} } } }; } },
    from: t => new Q(t),
    rpc: async (fn, args) => { try { return { data: RPC[fn] ? RPC[fn](args || {}) : null, error: RPC[fn] ? null : { message: 'Not available in demo' } }; } catch (e) { return err(e.message); } },
    channel() { const c = { on() { return c; }, subscribe() { return c; } }; return c; }, removeChannel() {},
    storage: { from: () => ({ upload: async (path, file) => { files[path] = file; return { data: { path }, error: null }; },
      createSignedUrl: async path => ({ data: { signedUrl: files[path] ? URL.createObjectURL(files[path]) : '' }, error: null }), remove: async () => ({ error: null }) }) }
  }; } };
})();
