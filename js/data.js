// Savora data layer. Single source of truth for every module.
// Replace this file's internals with API calls later; screens keep calling
// list/get/create/update/remove and never touch localStorage directly.
(function (global) {
  'use strict';
  var KEY = 'savora.data.v1';
  var SESSION_KEY = 'savora.session';

  // Money records can never be deleted, only cancelled/reversed with a reason.
  var PROTECTED = ['bills', 'payments', 'expenses', 'payroll', 'stockPurchases', 'stockWastage', 'subscriptions', 'subPayments'];
  var READONLY = ['audit'];

  function uid(p) { return (p || 'r') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var c = new Date(d); c.setDate(c.getDate() + n); return c; }

  function seed() {
    var today = new Date();
    var d0 = iso(today);

    var branches = [
      { id: 'b1', name: 'Main Branch - Gulberg', address: '21 Food Street, Lahore', phone: '042-3550101', head: 'Manager User' },
      { id: 'b2', name: 'City Branch - Mall Road', address: '8 Mall Road, Lahore', phone: '042-3550102', head: 'Sara Ahmed' }
    ];
    var menuCategories = [
      { id: 'mc1', name: 'Starters' }, { id: 'mc2', name: 'BBQ' },
      { id: 'mc3', name: 'Curries' }, { id: 'mc4', name: 'Burgers' },
      { id: 'mc5', name: 'Desserts' }, { id: 'mc6', name: 'Drinks' }
    ];
    var menuItems = [
      { id: 'mi1', name: 'Chicken Tikka', categoryId: 'mc2', price: 550, available: 'Yes', description: 'Charcoal grilled, served with chutney.' },
      { id: 'mi2', name: 'Seekh Kebab', categoryId: 'mc2', price: 600, available: 'Yes', description: 'Minced beef kebab, four pieces.' },
      { id: 'mi3', name: 'Chicken Karahi', categoryId: 'mc3', price: 1250, available: 'Yes', description: 'Half karahi, cooked in tomato and green chilli.' },
      { id: 'mi4', name: 'Palak Paneer', categoryId: 'mc3', price: 850, available: 'Yes', description: 'Spinach and cottage cheese curry.' },
      { id: 'mi5', name: 'Samosa (2 pcs)', categoryId: 'mc1', price: 120, available: 'Yes', description: 'Potato and pea filling.' },
      { id: 'mi6', name: 'Chicken Soup', categoryId: 'mc1', price: 250, available: 'Yes', description: 'Hot and sour style.' },
      { id: 'mi7', name: 'Zinger Burger', categoryId: 'mc4', price: 520, available: 'Yes', description: 'Crispy fillet, mayo and lettuce.' },
      { id: 'mi8', name: 'Beef Burger', categoryId: 'mc4', price: 640, available: 'Yes', description: 'Grilled patty with cheddar.' },
      { id: 'mi9', name: 'Gulab Jamun (4 pcs)', categoryId: 'mc5', price: 300, available: 'Yes', description: 'Served warm in syrup.' },
      { id: 'mi10', name: 'Kheer', categoryId: 'mc5', price: 280, available: 'Yes', description: 'Rice pudding with pistachio.' },
      { id: 'mi11', name: 'Fresh Lime', categoryId: 'mc6', price: 180, available: 'Yes', description: 'Sweet or salted.' },
      { id: 'mi12', name: 'Soft Drink', categoryId: 'mc6', price: 120, available: 'Yes', description: '330ml can.' },
      { id: 'mi13', name: 'Mutton Karahi', categoryId: 'mc3', price: 2100, available: 'No', description: 'Available on weekends only.' }
    ];
    var tables = [
      { id: 'tb1', name: 'T1', seats: 4, area: 'Indoor', status: 'Free' },
      { id: 'tb2', name: 'T2', seats: 4, area: 'Indoor', status: 'Occupied' },
      { id: 'tb3', name: 'T3', seats: 2, area: 'Indoor', status: 'Free' },
      { id: 'tb4', name: 'T4', seats: 6, area: 'Outdoor', status: 'Occupied' },
      { id: 'tb5', name: 'T5', seats: 6, area: 'Outdoor', status: 'Free' },
      { id: 'tb6', name: 'T6', seats: 8, area: 'Family Hall', status: 'Reserved' },
      { id: 'tb7', name: 'T7', seats: 2, area: 'Indoor', status: 'Free' },
      { id: 'tb8', name: 'T8', seats: 4, area: 'Family Hall', status: 'Free' }
    ];
    var reservations = [
      { id: 'rv1', name: 'Imran Sheikh', phone: '0301-2200101', tableId: 'tb6', date: d0, time: '20:00', guests: 8, status: 'Confirmed' },
      { id: 'rv2', name: 'Nadia Malik', phone: '0301-2200102', tableId: 'tb5', date: iso(addDays(today, 1)), time: '19:30', guests: 5, status: 'Confirmed' },
      { id: 'rv3', name: 'Omar Farooq', phone: '0301-2200103', tableId: 'tb3', date: iso(addDays(today, 2)), time: '13:00', guests: 2, status: 'Pending' }
    ];
    // Orders: today's dine-in, takeaway and delivery
    var orders = [
      { id: 'o1', orderNo: 'ORD-' + d0.replace(/-/g, '') + '-01', type: 'Dine-in', tableId: 'tb2', riderId: '', customer: '', phone: '', date: d0, time: '13:10', status: 'Served' },
      { id: 'o2', orderNo: 'ORD-' + d0.replace(/-/g, '') + '-02', type: 'Takeaway', tableId: '', riderId: '', customer: 'Walk-in', phone: '', date: d0, time: '13:40', status: 'Ready' },
      { id: 'o3', orderNo: 'ORD-' + d0.replace(/-/g, '') + '-03', type: 'Delivery', tableId: '', riderId: 'rd1', customer: 'Adeel Raza', phone: '0300-4455101', date: d0, time: '14:05', status: 'Preparing' },
      { id: 'o4', orderNo: 'ORD-' + d0.replace(/-/g, '') + '-04', type: 'Dine-in', tableId: 'tb4', riderId: '', customer: '', phone: '', date: d0, time: '14:20', status: 'Preparing' },
      { id: 'o5', orderNo: 'ORD-' + iso(addDays(today, -1)).replace(/-/g, '') + '-01', type: 'Dine-in', tableId: 'tb1', riderId: '', customer: '', phone: '', date: iso(addDays(today, -1)), time: '20:15', status: 'Served' },
      { id: 'o6', orderNo: 'ORD-' + iso(addDays(today, -1)).replace(/-/g, '') + '-02', type: 'Delivery', tableId: '', riderId: 'rd2', customer: 'Hina Tariq', phone: '0300-4455102', date: iso(addDays(today, -1)), time: '21:00', status: 'Delivered' }
    ];
    var orderItems = [
      { id: 'oi1', orderId: 'o1', itemId: 'mi1', qty: 2, price: 550 },
      { id: 'oi2', orderId: 'o1', itemId: 'mi11', qty: 2, price: 180 },
      { id: 'oi3', orderId: 'o2', itemId: 'mi7', qty: 1, price: 520 },
      { id: 'oi4', orderId: 'o2', itemId: 'mi12', qty: 1, price: 120 },
      { id: 'oi5', orderId: 'o3', itemId: 'mi3', qty: 1, price: 1250 },
      { id: 'oi6', orderId: 'o3', itemId: 'mi9', qty: 1, price: 300 },
      { id: 'oi7', orderId: 'o4', itemId: 'mi2', qty: 3, price: 600 },
      { id: 'oi8', orderId: 'o4', itemId: 'mi10', qty: 2, price: 280 },
      { id: 'oi9', orderId: 'o5', itemId: 'mi4', qty: 1, price: 850 },
      { id: 'oi10', orderId: 'o5', itemId: 'mi5', qty: 2, price: 120 },
      { id: 'oi11', orderId: 'o6', itemId: 'mi8', qty: 2, price: 640 },
      { id: 'oi12', orderId: 'o6', itemId: 'mi12', qty: 2, price: 120 }
    ];
    // Bills: one per served order, totals always computed from order items
    var bills = [
      { id: 'bl1', billNo: 'BILL-' + d0.replace(/-/g, '') + '-01', orderId: 'o1', discount: 0, date: d0, status: 'Active', reason: '' },
      { id: 'bl2', billNo: 'BILL-' + d0.replace(/-/g, '') + '-02', orderId: 'o2', discount: 50, date: d0, status: 'Active', reason: '' },
      { id: 'bl3', billNo: 'BILL-' + iso(addDays(today, -1)).replace(/-/g, '') + '-01', orderId: 'o5', discount: 0, date: iso(addDays(today, -1)), status: 'Active', reason: '' }
    ];
    var payments = [
      { id: 'pm1', billId: 'bl1', amount: 1460, date: d0, method: 'Card', status: 'Active', reason: '' },
      { id: 'pm2', billId: 'bl3', amount: 1090, date: iso(addDays(today, -1)), method: 'Cash', status: 'Active', reason: '' }
    ];
    var discounts = [
      { id: 'dc1', name: 'Lunch special 10%', code: 'LUNCH10', type: 'Percent', value: 10, active: 'Yes' },
      { id: 'dc2', name: 'Student deal', code: 'STUDENT', type: 'Percent', value: 15, active: 'Yes' },
      { id: 'dc3', name: 'PKR 200 off', code: 'SAVE200', type: 'Fixed', value: 200, active: 'No' }
    ];
    var staff = [
      { id: 'sf1', name: 'Manager User', role: 'Manager', phone: '0300-1110201', email: 'manager@savora.demo', salary: 90000, branchId: 'b1', status: 'Active' },
      { id: 'sf2', name: 'Ali Raza', role: 'Head Chef', phone: '0300-1110202', email: 'chef@savora.demo', salary: 75000, branchId: 'b1', status: 'Active' },
      { id: 'sf3', name: 'Bilal Ahmed', role: 'Waiter', phone: '0300-1110203', email: 'waiter@savora.demo', salary: 40000, branchId: 'b1', status: 'Active' },
      { id: 'sf4', name: 'Sana Khan', role: 'Cashier', phone: '0300-1110204', email: 'cashier@savora.demo', salary: 45000, branchId: 'b1', status: 'Active' },
      { id: 'sf5', name: 'Zoya Aslam', role: 'Waiter', phone: '0300-1110205', email: 'zoya@savora.demo', salary: 40000, branchId: 'b2', status: 'Active' },
      { id: 'sf6', name: 'Kamran Ali', role: 'Kitchen Helper', phone: '0300-1110206', email: 'kamran@savora.demo', salary: 35000, branchId: 'b1', status: 'Active' }
    ];
    var last5 = [];
    for (var i = 4; i >= 0; i--) last5.push(iso(addDays(today, -i)));
    var staffAttendance = [];
    last5.forEach(function (day, di) {
      staff.forEach(function (s, si) {
        var r = (si * 3 + di * 7) % 14;
        staffAttendance.push({ id: uid('sa'), staffId: s.id, date: day, status: r < 11 ? 'Present' : (r < 13 ? 'Late' : 'Absent') });
      });
    });
    var shifts = [
      { id: 'sh1', staffId: 'sf3', day: 'Mon', startTime: '11:00', endTime: '19:00', branchId: 'b1' },
      { id: 'sh2', staffId: 'sf3', day: 'Tue', startTime: '11:00', endTime: '19:00', branchId: 'b1' },
      { id: 'sh3', staffId: 'sf4', day: 'Mon', startTime: '10:00', endTime: '20:00', branchId: 'b1' },
      { id: 'sh4', staffId: 'sf2', day: 'Wed', startTime: '10:00', endTime: '22:00', branchId: 'b1' },
      { id: 'sh5', staffId: 'sf5', day: 'Fri', startTime: '12:00', endTime: '20:00', branchId: 'b2' }
    ];
    var inventory = [
      { id: 'in1', name: 'Chicken (raw)', unit: 'kg', stock: 24, minStock: 15, costPerUnit: 620 },
      { id: 'in2', name: 'Beef (raw)', unit: 'kg', stock: 9, minStock: 12, costPerUnit: 950 },
      { id: 'in3', name: 'Basmati rice', unit: 'kg', stock: 40, minStock: 20, costPerUnit: 320 },
      { id: 'in4', name: 'Cooking oil', unit: 'litre', stock: 6, minStock: 10, costPerUnit: 540 },
      { id: 'in5', name: 'Tomatoes', unit: 'kg', stock: 12, minStock: 8, costPerUnit: 160 },
      { id: 'in6', name: 'Paneer', unit: 'kg', stock: 4, minStock: 5, costPerUnit: 1100 },
      { id: 'in7', name: 'Soft drink cans', unit: 'cans', stock: 90, minStock: 48, costPerUnit: 65 }
    ];
    var suppliers = [
      { id: 'sp1', name: 'Fresh Farms', phone: '042-3570101', items: 'Chicken, beef', status: 'Active' },
      { id: 'sp2', name: 'Green Grocers', phone: '042-3570102', items: 'Vegetables, fruit', status: 'Active' },
      { id: 'sp3', name: 'Bulk Foods Ltd', phone: '042-3570103', items: 'Rice, oil, dry goods', status: 'Active' }
    ];
    var stockPurchases = [
      { id: 'pu1', itemId: 'in1', qty: 20, cost: 12400, supplierId: 'sp1', date: iso(addDays(today, -3)), status: 'Active', reason: '' },
      { id: 'pu2', itemId: 'in3', qty: 25, cost: 8000, supplierId: 'sp3', date: iso(addDays(today, -6)), status: 'Active', reason: '' },
      { id: 'pu3', itemId: 'in5', qty: 10, cost: 1600, supplierId: 'sp2', date: d0, status: 'Active', reason: '' }
    ];
    var stockWastage = [
      { id: 'wa1', itemId: 'in5', qty: 2, reason: 'Spoiled in storage', date: iso(addDays(today, -2)), status: 'Active' },
      { id: 'wa2', itemId: 'in1', qty: 1, reason: 'Burned during service', date: d0, status: 'Active' }
    ];
    var recipes = [
      { id: 'rc1', itemId: 'mi3', ingredientId: 'in1', qtyPerServing: 0.4 },
      { id: 'rc2', itemId: 'mi3', ingredientId: 'in5', qtyPerServing: 0.3 },
      { id: 'rc3', itemId: 'mi1', ingredientId: 'in1', qtyPerServing: 0.25 },
      { id: 'rc4', itemId: 'mi4', ingredientId: 'in6', qtyPerServing: 0.2 },
      { id: 'rc5', itemId: 'mi12', ingredientId: 'in7', qtyPerServing: 1 }
    ];
    var specials = [
      { id: 'ds1', itemId: 'mi3', label: 'Weekend karahi deal', discountPercent: 15, date: iso(addDays(today, 2)), active: 'Yes' },
      { id: 'ds2', itemId: 'mi9', label: 'Dessert of the day', discountPercent: 10, date: d0, active: 'Yes' }
    ];
    var riders = [
      { id: 'rd1', name: 'Adnan Yousaf', phone: '0311-3330101', vehicle: 'Bike - LEA 7741', deliveries: 3, status: 'On duty' },
      { id: 'rd2', name: 'Waqar Younis', phone: '0311-3330102', vehicle: 'Bike - LEA 8842', deliveries: 5, status: 'On duty' },
      { id: 'rd3', name: 'Tanveer Hussain', phone: '0311-3330103', vehicle: 'Bike - LEA 9953', deliveries: 0, status: 'Off duty' }
    ];
    var feedback = [
      { id: 'fb1', name: 'Adeel Raza', rating: 5, comment: 'Karahi was excellent, delivery was quick.', date: d0 },
      { id: 'fb2', name: 'Hina Tariq', rating: 4, comment: 'Good food, burger arrived slightly cold.', date: iso(addDays(today, -1)) },
      { id: 'fb3', name: 'Usman Ghani', rating: 3, comment: 'Waited a bit long for the table.', date: iso(addDays(today, -2)) }
    ];
    var expenses = [
      { id: 'ex1', title: 'Electricity bill', category: 'Utilities', amount: 58000, date: iso(addDays(today, -5)), status: 'Active', reason: '' },
      { id: 'ex2', title: 'Kitchen gas cylinders', category: 'Kitchen', amount: 14500, date: iso(addDays(today, -2)), status: 'Active', reason: '' },
      { id: 'ex3', title: 'Cleaning supplies', category: 'Maintenance', amount: 6200, date: d0, status: 'Active', reason: '' }
    ];
    var month = d0.slice(0, 7);
    var payroll = staff.map(function (s, i) {
      return { id: 'pr' + (i + 1), staffId: s.id, month: month, basic: s.salary, allowances: 4000, deduction: 0, date: iso(addDays(today, -1)), status: 'Active', reason: '' };
    });
    var users = [
      { id: 'u1', name: 'Manager User', email: 'manager@savora.demo', password: 'manager123', role: 'Manager', status: 'Active' },
      { id: 'u2', name: 'Bilal Ahmed', email: 'waiter@savora.demo', password: 'waiter123', role: 'Waiter', status: 'Active' },
      { id: 'u3', name: 'Ali Raza', email: 'kitchen@savora.demo', password: 'kitchen123', role: 'Kitchen', status: 'Active' },
      { id: 'u4', name: 'Sana Khan', email: 'cashier@savora.demo', password: 'cashier123', role: 'Cashier', status: 'Active' }
    ];
    var settings = [
      { id: 'set1', key: 'Restaurant name', value: 'Savora Demo Grill' },
      { id: 'set2', key: 'Currency', value: 'PKR' },
      { id: 'set3', key: 'Service tax (%)', value: '5' },
      { id: 'set4', key: 'Opening hours', value: '12:00 - 23:00' }
    ];
    var notifications = [
      { id: 'nt1', title: 'Low stock alert', body: 'Cooking oil and paneer are below minimum stock.', audience: 'Kitchen', date: d0 },
      { id: 'nt2', title: 'Reservation tonight', body: 'Family hall reserved for 8 guests at 20:00.', audience: 'Waiter', date: iso(addDays(today, -1)) }
    ];
    var messages = [
      { id: 'ms1', name: 'Sara Nawaz', email: 'sara@example.com', subject: 'Birthday booking', body: 'Table for 12 on Saturday, please share the set-menu options.', date: iso(addDays(today, -1)), status: 'New' },
      { id: 'ms2', name: 'Hamza Iqbal', email: 'hamza@example.com', subject: 'Catering quote', body: 'Office lunch for 40 people next Friday.', date: d0, status: 'New' }
    ];
    var tenants = [
      { id: 'tn1', name: 'Savora Demo Grill', plan: 'Pro', domain: 'main.savora.demo', status: 'Active' },
      { id: 'tn2', name: 'Mall Road Kitchen', plan: 'Basic', domain: 'mall.savora.demo', status: 'Trial' }
    ];
    var plans = [
      { id: 'pl1', name: 'Basic', price: 6000, period: 'month', maxTables: 30, features: 'Menu, orders, bills, reservations, staff' },
      { id: 'pl2', name: 'Pro', price: 12000, period: 'month', maxTables: 100, features: 'Everything in Basic plus inventory, payroll, riders' }
    ];
    var subscriptions = [
      { id: 'sb1', tenantId: 'tn1', planId: 'pl2', startDate: iso(addDays(today, -45)), status: 'Active', reason: '' },
      { id: 'sb2', tenantId: 'tn2', planId: 'pl1', startDate: iso(addDays(today, -8)), status: 'Active', reason: '' }
    ];
    var subPayments = [
      { id: 'sp1', subscriptionId: 'sb1', amount: 12000, date: iso(addDays(today, -15)), method: 'Bank Transfer', status: 'Active', reason: '' },
      { id: 'sp2', subscriptionId: 'sb2', amount: 6000, date: iso(addDays(today, -8)), method: 'Cash', status: 'Active', reason: '' }
    ];

    return {
      version: 1,
      menuItems: menuItems, menuCategories: menuCategories, tables: tables, reservations: reservations,
      orders: orders, orderItems: orderItems, bills: bills, payments: payments, discounts: discounts,
      staff: staff, staffAttendance: staffAttendance, shifts: shifts, inventory: inventory,
      stockPurchases: stockPurchases, stockWastage: stockWastage, suppliers: suppliers, recipes: recipes,
      specials: specials, riders: riders, feedback: feedback, expenses: expenses, payroll: payroll,
      users: users, branches: branches, settings: settings, notifications: notifications, messages: messages,
      tenants: tenants, plans: plans, subscriptions: subscriptions, subPayments: subPayments,
      audit: [{ id: uid('au'), action: 'Seed', module: 'system', detail: 'Demo data loaded', time: new Date().toISOString(), user: 'system' }]
    };
  }

  var state = null, restored = false;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* keep in memory */ } }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) { state = seed(); save(); return; }
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.menuItems)) throw new Error('shape');
      state = parsed;
    } catch (e) { state = seed(); restored = true; save(); }
  }

  function audit(action, module, detail) {
    var s = getSession() || { name: 'guest' };
    state.audit.unshift({ id: uid('au'), action: action, module: module, detail: detail, time: new Date().toISOString(), user: s.name || 'guest' });
    if (state.audit.length > 200) state.audit.length = 200;
  }

  // ---- Public API (swap these bodies for fetch() calls later) ----
  function list(m) { return state[m] || []; }
  function get(m, id) { return (state[m] || []).find(function (r) { return r.id === id; }) || null; }
  function create(m, rec) {
    rec.id = rec.id || uid(m.slice(0, 2));
    state[m].push(rec);
    audit('Create', m, rec.name || rec.title || rec.orderNo || rec.billNo || rec.key || rec.id);
    save();
    return rec;
  }
  function update(m, id, patch) {
    var r = get(m, id);
    if (!r) return null;
    Object.keys(patch).forEach(function (k) { r[k] = patch[k]; });
    audit('Update', m, r.name || r.title || r.orderNo || r.billNo || r.key || id);
    save();
    return r;
  }
  function remove(m, id) {
    if (PROTECTED.indexOf(m) >= 0 || READONLY.indexOf(m) >= 0) return false;
    state[m] = state[m].filter(function (r) { return r.id !== id; });
    audit('Delete', m, id);
    save();
    return true;
  }
  // Cancel or reverse a money record instead of deleting it. Reason required.
  function cancel(m, id, reason, verb) {
    if (PROTECTED.indexOf(m) < 0) return false;
    var r = get(m, id);
    if (!r) return false;
    r.status = verb === 'Reverse' ? 'Reversed' : 'Cancelled';
    r.reason = reason;
    audit(verb || 'Cancel', m, id + ' - ' + reason);
    save();
    return true;
  }

  // ---- Correct math helpers ----
  function pkr(n) { return 'PKR ' + Math.round(n).toLocaleString('en-PK'); }
  function orderTotal(orderId) {
    return list('orderItems').filter(function (i) { return i.orderId === orderId; })
      .reduce(function (s, i) { return s + (+i.qty || 0) * (+i.price || 0); }, 0);
  }
  function billTotal(b) {
    var sub = orderTotal(b.orderId);
    var disc = b.discountType === 'Percent' ? sub * ((+b.discount || 0) / 100) : (+b.discount || 0);
    return Math.max(0, sub - disc);
  }
  function billPaid(billId) {
    return list('payments').filter(function (p) { return p.billId === billId && p.status === 'Active'; })
      .reduce(function (s, p) { return s + (+p.amount || 0); }, 0);
  }
  function stockOf(itemId) {
    var item = get('inventory', itemId);
    if (!item) return 0;
    var purchased = list('stockPurchases').filter(function (p) { return p.itemId === itemId && p.status === 'Active'; })
      .reduce(function (s, p) { return s + (+p.qty || 0); }, 0);
    var wasted = list('stockWastage').filter(function (w) { return w.itemId === itemId && w.status === 'Active'; })
      .reduce(function (s, w) { return s + (+w.qty || 0); }, 0);
    return (+item.stock || 0) + purchased - wasted;
  }
  function payrollNet(pr) { return (+pr.basic || 0) + (+pr.allowances || 0) - (+pr.deduction || 0); }
  function attendancePercent(staffId) {
    var rows = list('staffAttendance').filter(function (a) { return a.staffId === staffId; });
    if (!rows.length) return null;
    var ok = rows.filter(function (a) { return a.status === 'Present' || a.status === 'Late'; }).length;
    return Math.round(100 * ok / rows.length);
  }

  // ---- Export / import ----
  function exportJSON() { return JSON.stringify(state, null, 2); }
  function importJSON(text) {
    var parsed = JSON.parse(text); // throws on bad JSON, caller shows the error
    if (!parsed || !Array.isArray(parsed.menuItems)) throw new Error('Not a Savora backup file.');
    state = parsed;
    save();
    audit('Import', 'system', 'Data restored from JSON backup');
    return true;
  }
  function resetDemo() { state = seed(); save(); }

  // ---- Demo session ----
  function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }
  function setSession(s) { try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {} }
  function clearSession() { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }

  load();

  global.SavoraData = {
    list: list, get: get, create: create, update: update, remove: remove, cancel: cancel,
    audit: audit, resetDemo: resetDemo, wasRestored: function () { return restored; },
    exportJSON: exportJSON, importJSON: importJSON,
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    PROTECTED: PROTECTED, READONLY: READONLY, uid: uid,
    pkr: pkr, orderTotal: orderTotal, billTotal: billTotal, billPaid: billPaid,
    stockOf: stockOf, payrollNet: payrollNet, attendancePercent: attendancePercent,
    itemName: function (id) { var i = get('menuItems', id); return i ? i.name : '—'; },
    categoryName: function (id) { var c = get('menuCategories', id); return c ? c.name : '—'; },
    tableName: function (id) { var t = get('tables', id); return t ? t.name : '—'; },
    staffName: function (id) { var s = get('staff', id); return s ? s.name : '—'; },
    riderName: function (id) { var r = get('riders', id); return r ? r.name : '—'; },
    supplierName: function (id) { var s = get('suppliers', id); return s ? s.name : '—'; },
    inventoryName: function (id) { var i = get('inventory', id); return i ? i.name : '—'; },
    branchName: function (id) { var b = get('branches', id); return b ? b.name : '—'; },
    planName: function (id) { var p = get('plans', id); return p ? p.name : '—'; },
    tenantName: function (id) { var t = get('tenants', id); return t ? t.name : '—'; }
  };
})(window);