// Describes all 31 modules: sidebar group, form fields, table columns, filters.
// The generic engine in modules.js renders any module from these definitions.
(function (global) {
  'use strict';
  var D = global.SavoraData;

  function opts(listFn, labelFn) {
    return function () { return listFn().map(function (r) { return { value: r.id, label: labelFn(r) }; }); };
  }
  var items = opts(function () { return D.list('menuItems'); }, function (i) { return i.name; });
  var cats = opts(function () { return D.list('menuCategories'); }, function (c) { return c.name; });
  var tables = opts(function () { return D.list('tables'); }, function (t) { return t.name; });
  var staff = opts(function () { return D.list('staff'); }, function (s) { return s.name; });
  var orders = opts(function () { return D.list('orders'); }, function (o) { return o.orderNo; });
  var bills = opts(function () { return D.list('bills'); }, function (b) { return b.billNo; });
  var inv = opts(function () { return D.list('inventory'); }, function (i) { return i.name; });
  var suppliers = opts(function () { return D.list('suppliers'); }, function (s) { return s.name; });
  var riders = opts(function () { return D.list('riders'); }, function (r) { return r.name; });
  var branches = opts(function () { return D.list('branches'); }, function (b) { return b.name; });
  var tenants = opts(function () { return D.list('tenants'); }, function (t) { return t.name; });
  var plans = opts(function () { return D.list('plans'); }, function (p) { return p.name + ' - PKR ' + p.price; });
  var subs = opts(function () { return D.list('subscriptions'); }, function (s) { return D.tenantName(s.tenantId) + ' (' + D.planName(s.planId) + ')'; });
  var staticOpts = function (arr) { return arr.map(function (v) { return { value: v, label: v }; }); };

  function col(key, label, extra) { return Object.assign({ key: key, label: label, sortable: true }, extra || {}); }
  function fld(key, label, type, extra) { return Object.assign({ key: key, label: label, type: type || 'text', required: true }, extra || {}); }
  var statusBadge = function (r) { return '<span class="badge ' + (r.status === 'Active' || r.status === 'Paid' || r.status === 'Delivered' || r.status === 'Served' || r.status === 'Yes' ? 'badge-success' : r.status === 'Cancelled' || r.status === 'Reversed' ? 'badge-danger' : 'badge-warning') + '">' + r.status + '</span>'; };

  var REGISTRY = [
    { key: 'menuItems', name: 'Menu Items', group: 'Menu',
      fields: [fld('name', 'Name'), fld('categoryId', 'Category', 'select', { options: cats }), fld('price', 'Price (PKR)', 'number', { min: 0 }),
        fld('available', 'Available', 'select', { options: staticOpts(['Yes', 'No']) }), { key: 'description', label: 'Description', type: 'textarea', required: false }],
      columns: [col('name', 'Name'), col('categoryId', 'Category', { fmt: function (r) { return D.categoryName(r.categoryId); } }),
        col('price', 'Price', { num: true, fmt: function (r) { return D.pkr(r.price); } }),
        col('available', 'Available', { fmt: function (r) { return '<span class="badge ' + (r.available === 'Yes' ? 'badge-success' : 'badge-warning') + '">' + r.available + '</span>'; } })],
      filters: [{ key: 'categoryId', label: 'Category', options: cats }, { key: 'available', label: 'Available', options: staticOpts(['Yes', 'No']) }], search: ['name', 'description'] },

    { key: 'menuCategories', name: 'Menu Categories', group: 'Menu',
      fields: [fld('name', 'Name')],
      columns: [col('name', 'Name')], filters: [], search: ['name'] },

    { key: 'specials', name: 'Daily Specials', group: 'Menu',
      fields: [fld('itemId', 'Menu item', 'select', { options: items }), fld('label', 'Label'), fld('discountPercent', 'Discount %', 'number', { min: 0 }), fld('date', 'Date', 'date'), fld('active', 'Active', 'select', { options: staticOpts(['Yes', 'No']) })],
      columns: [col('label', 'Special'), col('itemId', 'Item', { fmt: function (r) { return D.itemName(r.itemId); } }),
        col('discountPercent', 'Discount', { num: true, fmt: function (r) { return r.discountPercent + '%'; } }), col('date', 'Date'),
        col('active', 'Active', { fmt: function (r) { return '<span class="badge ' + (r.active === 'Yes' ? 'badge-success' : 'badge-warning') + '">' + r.active + '</span>'; } })],
      filters: [{ key: 'active', label: 'Active', options: staticOpts(['Yes', 'No']) }], search: ['label'] },

    { key: 'tables', name: 'Tables', group: 'Service',
      fields: [fld('name', 'Name'), fld('seats', 'Seats', 'number', { min: 1 }), fld('area', 'Area', 'select', { options: staticOpts(['Indoor', 'Outdoor', 'Family Hall']) }),
        fld('status', 'Status', 'select', { options: staticOpts(['Free', 'Occupied', 'Reserved']) })],
      columns: [col('name', 'Table'), col('seats', 'Seats', { num: true }), col('area', 'Area'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Free' ? 'badge-success' : r.status === 'Occupied' ? 'badge-warning' : 'badge-info') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'area', label: 'Area', options: staticOpts(['Indoor', 'Outdoor', 'Family Hall']) }, { key: 'status', label: 'Status', options: staticOpts(['Free', 'Occupied', 'Reserved']) }], search: ['name', 'area'] },

    { key: 'reservations', name: 'Reservations', group: 'Service',
      fields: [fld('name', 'Guest name'), fld('phone', 'Phone'), fld('tableId', 'Table', 'select', { options: tables }),
        fld('date', 'Date', 'date'), fld('time', 'Time'), fld('guests', 'Guests', 'number', { min: 1 }),
        fld('status', 'Status', 'select', { options: staticOpts(['Pending', 'Confirmed', 'Seated', 'Cancelled']) })],
      columns: [col('name', 'Guest'), col('date', 'Date'), col('time', 'Time'), col('tableId', 'Table', { fmt: function (r) { return D.tableName(r.tableId); } }),
        col('guests', 'Guests', { num: true }), col('status', 'Status', { fmt: statusBadge })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Pending', 'Confirmed', 'Seated', 'Cancelled']) }], search: ['name', 'phone'] },

    { key: 'orders', name: 'Orders', group: 'Service',
      fields: [fld('orderNo', 'Order No.'), fld('type', 'Type', 'select', { options: staticOpts(['Dine-in', 'Takeaway', 'Delivery']) }),
        fld('tableId', 'Table', 'select', { options: tables, required: false }), fld('riderId', 'Rider', 'select', { options: riders, required: false }),
        fld('customer', 'Customer name', { required: false }), fld('phone', 'Phone', { required: false }),
        fld('date', 'Date', 'date'), fld('time', 'Time'), fld('status', 'Status', 'select', { options: staticOpts(['Preparing', 'Ready', 'Served', 'Delivered', 'Cancelled']) })],
      columns: [col('orderNo', 'Order No.'), col('type', 'Type'), col('date', 'Date'), col('time', 'Time'),
        col('tableId', 'Table', { fmt: function (r) { return r.tableId ? D.tableName(r.tableId) : '—'; } }),
        col('total', 'Total', { num: true, get: function (r) { return D.orderTotal(r.id); }, fmt: function (r) { return D.pkr(D.orderTotal(r.id)); } }),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [{ key: 'type', label: 'Type', options: staticOpts(['Dine-in', 'Takeaway', 'Delivery']) }, { key: 'status', label: 'Status', options: staticOpts(['Preparing', 'Ready', 'Served', 'Delivered', 'Cancelled']) }],
      search: ['orderNo', 'customer'],
      detail: function (r) {
        var its = D.list('orderItems').filter(function (i) { return i.orderId === r.id; });
        return '<dt>Items</dt><dd>' + (its.length ? its.map(function (i) { return D.itemName(i.itemId) + ' × ' + i.qty + ' = ' + D.pkr(i.qty * i.price); }).join('<br>') : 'None') + '</dd>' +
          '<dt>Order total</dt><dd>' + D.pkr(D.orderTotal(r.id)) + '</dd>';
      } },

    { key: 'orderItems', name: 'Order Items', group: 'Kitchen',
      fields: [fld('orderId', 'Order', 'select', { options: orders }), fld('itemId', 'Menu item', 'select', { options: items }),
        fld('qty', 'Quantity', 'number', { min: 1 }), fld('price', 'Unit price (PKR)', 'number', { min: 0 })],
      columns: [col('orderId', 'Order', { fmt: function (r) { var o = D.get('orders', r.orderId); return o ? o.orderNo : '—'; } }),
        col('itemId', 'Item', { fmt: function (r) { return D.itemName(r.itemId); } }), col('qty', 'Qty', { num: true }),
        col('price', 'Unit price', { num: true, fmt: function (r) { return D.pkr(r.price); } }),
        col('line', 'Line total', { num: true, get: function (r) { return r.qty * r.price; }, fmt: function (r) { return D.pkr(r.qty * r.price); } })],
      filters: [{ key: 'orderId', label: 'Order', options: orders }], search: [] },

    { key: 'bills', name: 'Bills', group: 'Finance', protected: true,
      fields: [fld('billNo', 'Bill No.'), fld('orderId', 'Order', 'select', { options: orders }),
        fld('discount', 'Discount (PKR)', 'number', { min: 0, required: false })],
      columns: [col('billNo', 'Bill No.'), col('orderId', 'Order', { fmt: function (r) { var o = D.get('orders', r.orderId); return o ? o.orderNo : '—'; } }),
        col('total', 'Total', { num: true, get: function (r) { return D.billTotal(r); }, fmt: function (r) { return D.pkr(D.billTotal(r)); } }),
        col('paid', 'Paid', { num: true, get: function (r) { return D.billPaid(r.id); }, fmt: function (r) { return D.pkr(D.billPaid(r.id)); } }),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [], search: ['billNo'],
      detail: function (r) { return '<dt>Order total</dt><dd>' + D.pkr(D.orderTotal(r.orderId)) + '</dd><dt>Bill total (after discount)</dt><dd>' + D.pkr(D.billTotal(r)) + '</dd><dt>Paid</dt><dd>' + D.pkr(D.billPaid(r.id)) + '</dd><dt>Balance</dt><dd>' + D.pkr(Math.max(0, D.billTotal(r) - D.billPaid(r.id))) + '</dd>'; } },

    { key: 'payments', name: 'Payments', group: 'Finance', protected: true, reverseVerb: 'Reverse',
      fields: [fld('billId', 'Bill', 'select', { options: bills }), fld('amount', 'Amount (PKR)', 'number', { min: 1 }),
        fld('date', 'Date', 'date'), fld('method', 'Method', 'select', { options: staticOpts(['Cash', 'Card', 'Wallet']) })],
      columns: [col('date', 'Date'), col('billId', 'Bill', { fmt: function (r) { var b = D.get('bills', r.billId); return b ? b.billNo : '—'; } }),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }), col('method', 'Method'),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [{ key: 'method', label: 'Method', options: staticOpts(['Cash', 'Card', 'Wallet']) }], search: [] },

    { key: 'discounts', name: 'Discounts & Coupons', group: 'Finance',
      fields: [fld('name', 'Name'), fld('code', 'Code'), fld('type', 'Type', 'select', { options: staticOpts(['Percent', 'Fixed']) }),
        fld('value', 'Value', 'number', { min: 0 }), fld('active', 'Active', 'select', { options: staticOpts(['Yes', 'No']) })],
      columns: [col('name', 'Name'), col('code', 'Code'), col('type', 'Type'),
        col('value', 'Value', { num: true, fmt: function (r) { return r.type === 'Percent' ? r.value + '%' : D.pkr(r.value); } }),
        col('active', 'Active', { fmt: function (r) { return '<span class="badge ' + (r.active === 'Yes' ? 'badge-success' : 'badge-warning') + '">' + r.active + '</span>'; } })],
      filters: [{ key: 'type', label: 'Type', options: staticOpts(['Percent', 'Fixed']) }], search: ['name', 'code'] },

    { key: 'staff', name: 'Staff', group: 'People',
      fields: [fld('name', 'Name'), fld('role', 'Role', 'select', { options: staticOpts(['Manager', 'Head Chef', 'Chef', 'Waiter', 'Cashier', 'Kitchen Helper']) }),
        fld('phone', 'Phone'), { key: 'email', label: 'Email', type: 'email', required: true },
        fld('branchId', 'Branch', 'select', { options: branches }), fld('salary', 'Monthly salary (PKR)', 'number', { min: 0 }),
        fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Inactive']) })],
      columns: [col('name', 'Name'), col('role', 'Role'), col('branchId', 'Branch', { fmt: function (r) { return D.branchName(r.branchId); } }),
        col('salary', 'Salary', { num: true, fmt: function (r) { return D.pkr(r.salary); } }),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'role', label: 'Role', options: staticOpts(['Manager', 'Head Chef', 'Chef', 'Waiter', 'Cashier', 'Kitchen Helper']) }], search: ['name', 'email', 'phone'] },

    { key: 'staffAttendance', name: 'Staff Attendance', group: 'People',
      fields: [fld('staffId', 'Staff member', 'select', { options: staff }), fld('date', 'Date', 'date'),
        fld('status', 'Status', 'select', { options: staticOpts(['Present', 'Late', 'Absent']) })],
      columns: [col('date', 'Date'), col('staffId', 'Staff', { fmt: function (r) { return D.staffName(r.staffId); } }),
        col('status', 'Status', { fmt: function (r) { var c = r.status === 'Present' ? 'badge-success' : r.status === 'Late' ? 'badge-warning' : 'badge-danger'; return '<span class="badge ' + c + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Present', 'Late', 'Absent']) }], search: [] },

    { key: 'shifts', name: 'Shifts & Rosters', group: 'People',
      fields: [fld('staffId', 'Staff member', 'select', { options: staff }), fld('day', 'Day', 'select', { options: staticOpts(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) }),
        fld('startTime', 'Start time'), fld('endTime', 'End time'), fld('branchId', 'Branch', 'select', { options: branches })],
      columns: [col('staffId', 'Staff', { fmt: function (r) { return D.staffName(r.staffId); } }), col('day', 'Day'),
        col('startTime', 'Start'), col('endTime', 'End'), col('branchId', 'Branch', { fmt: function (r) { return D.branchName(r.branchId); } })],
      filters: [{ key: 'day', label: 'Day', options: staticOpts(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) }], search: [] },

    { key: 'users', name: 'Users & Roles', group: 'People',
      fields: [fld('name', 'Name'), { key: 'email', label: 'Email', type: 'email', required: true },
        fld('role', 'Role', 'select', { options: staticOpts(['Manager', 'Waiter', 'Kitchen', 'Cashier']) }),
        fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Inactive']) })],
      columns: [col('name', 'Name'), col('email', 'Email'), col('role', 'Role'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      note: 'Demo only: passwords are sample data, never real ones.',
      filters: [{ key: 'role', label: 'Role', options: staticOpts(['Manager', 'Waiter', 'Kitchen', 'Cashier']) }], search: ['name', 'email'] },

    { key: 'inventory', name: 'Inventory Items', group: 'Inventory',
      fields: [fld('name', 'Name'), fld('unit', 'Unit', 'select', { options: staticOpts(['kg', 'litre', 'pcs', 'cans', 'bags']) }),
        fld('stock', 'Opening stock', 'number', { min: 0 }), fld('minStock', 'Minimum stock', 'number', { min: 0 }),
        fld('costPerUnit', 'Cost per unit (PKR)', 'number', { min: 0 })],
      columns: [col('name', 'Item'), col('unit', 'Unit'),
        col('stockNow', 'In stock', { num: true, get: function (r) { return D.stockOf(r.id); }, fmt: function (r) { return D.stockOf(r.id) + ' ' + r.unit; } }),
        col('minStock', 'Min', { num: true }),
        col('alert', 'Alert', { get: function (r) { return D.stockOf(r.id) < r.minStock ? 'low' : 'ok'; }, fmt: function (r) { return D.stockOf(r.id) < r.minStock ? '<span class="badge badge-danger">Low stock</span>' : '<span class="badge badge-success">OK</span>'; } })],
      filters: [], search: ['name'] },

    { key: 'stockPurchases', name: 'Stock Purchases', group: 'Inventory', protected: true,
      fields: [fld('itemId', 'Item', 'select', { options: inv }), fld('qty', 'Quantity', 'number', { min: 1 }),
        fld('cost', 'Total cost (PKR)', 'number', { min: 1 }), fld('supplierId', 'Supplier', 'select', { options: suppliers }), fld('date', 'Date', 'date')],
      columns: [col('date', 'Date'), col('itemId', 'Item', { fmt: function (r) { return D.inventoryName(r.itemId); } }), col('qty', 'Qty', { num: true }),
        col('cost', 'Cost', { num: true, fmt: function (r) { return D.pkr(r.cost); } }),
        col('supplierId', 'Supplier', { fmt: function (r) { return D.supplierName(r.supplierId); } }),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [], search: [] },

    { key: 'stockWastage', name: 'Stock Wastage', group: 'Inventory', protected: true,
      fields: [fld('itemId', 'Item', 'select', { options: inv }), fld('qty', 'Quantity', 'number', { min: 1 }),
        { key: 'reason', label: 'Reason', type: 'textarea' }, fld('date', 'Date', 'date')],
      columns: [col('date', 'Date'), col('itemId', 'Item', { fmt: function (r) { return D.inventoryName(r.itemId); } }), col('qty', 'Qty', { num: true }),
        col('reason', 'Reason'), col('status', 'Status', { fmt: statusBadge })],
      filters: [], search: [] },

    { key: 'suppliers', name: 'Suppliers', group: 'Inventory',
      fields: [fld('name', 'Name'), fld('phone', 'Phone'), fld('items', 'Items supplied'), fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Inactive']) })],
      columns: [col('name', 'Name'), col('phone', 'Phone'), col('items', 'Items'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [], search: ['name', 'items'] },

    { key: 'recipes', name: 'Recipes', group: 'Kitchen',
      fields: [fld('itemId', 'Menu item', 'select', { options: items }), fld('ingredientId', 'Ingredient', 'select', { options: inv }),
        fld('qtyPerServing', 'Qty per serving', 'number', { min: 0.01, step: 'any' })],
      columns: [col('itemId', 'Menu item', { fmt: function (r) { return D.itemName(r.itemId); } }),
        col('ingredientId', 'Ingredient', { fmt: function (r) { return D.inventoryName(r.ingredientId); } }),
        col('qtyPerServing', 'Per serving', { num: true })],
      filters: [{ key: 'itemId', label: 'Menu item', options: items }], search: [] },

    { key: 'riders', name: 'Delivery Riders', group: 'Kitchen',
      fields: [fld('name', 'Name'), fld('phone', 'Phone'), fld('vehicle', 'Vehicle'),
        fld('deliveries', 'Deliveries today', 'number', { min: 0 }), fld('status', 'Status', 'select', { options: staticOpts(['On duty', 'Off duty']) })],
      columns: [col('name', 'Name'), col('phone', 'Phone'), col('vehicle', 'Vehicle'), col('deliveries', 'Deliveries', { num: true }),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'On duty' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['On duty', 'Off duty']) }], search: ['name', 'phone'] },

    { key: 'feedback', name: 'Customer Feedback', group: 'Service',
      fields: [fld('name', 'Guest name'), fld('rating', 'Rating (1-5)', 'number', { min: 1 }), { key: 'comment', label: 'Comment', type: 'textarea' }, fld('date', 'Date', 'date')],
      columns: [col('date', 'Date'), col('name', 'Guest'), col('rating', 'Rating', { num: true, fmt: function (r) { return '★'.repeat(Math.min(5, r.rating)); } }), col('comment', 'Comment')],
      filters: [], search: ['name', 'comment'] },

    { key: 'expenses', name: 'Expenses', group: 'Finance', protected: true,
      fields: [fld('title', 'Title'), fld('category', 'Category', 'select', { options: staticOpts(['Utilities', 'Kitchen', 'Maintenance', 'Marketing', 'Rent', 'Admin']) }),
        fld('amount', 'Amount (PKR)', 'number', { min: 1 }), fld('date', 'Date', 'date')],
      columns: [col('date', 'Date'), col('title', 'Title'), col('category', 'Category'),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [{ key: 'category', label: 'Category', options: staticOpts(['Utilities', 'Kitchen', 'Maintenance', 'Marketing', 'Rent', 'Admin']) }], search: ['title'] },

    { key: 'payroll', name: 'Payroll', group: 'Finance', protected: true,
      fields: [fld('staffId', 'Staff member', 'select', { options: staff }), fld('month', 'Month (YYYY-MM)'),
        fld('basic', 'Basic (PKR)', 'number', { min: 0 }), fld('allowances', 'Allowances (PKR)', 'number', { min: 0, required: false }),
        fld('deduction', 'Deduction (PKR)', 'number', { min: 0, required: false }), fld('date', 'Paid date', 'date')],
      columns: [col('staffId', 'Staff', { fmt: function (r) { return D.staffName(r.staffId); } }), col('month', 'Month'),
        col('net', 'Net pay', { num: true, get: function (r) { return D.payrollNet(r); }, fmt: function (r) { return D.pkr(D.payrollNet(r)); } }),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [], search: ['month'] },

    { key: 'branches', name: 'Branches', group: 'Admin',
      fields: [fld('name', 'Name'), fld('address', 'Address'), fld('phone', 'Phone'), fld('head', 'Branch head')],
      columns: [col('name', 'Name'), col('address', 'Address'), col('phone', 'Phone'), col('head', 'Head')],
      filters: [], search: ['name', 'address'] },

    { key: 'settings', name: 'Settings', group: 'Admin',
      fields: [fld('key', 'Setting'), fld('value', 'Value')],
      columns: [col('key', 'Setting'), col('value', 'Value')], filters: [], search: ['key', 'value'],
      note: 'Use the buttons above to export, import or reset the whole demo data set.' },

    { key: 'audit', name: 'Audit Log', group: 'Admin', readonly: true,
      fields: [], columns: [col('time', 'When', { fmt: function (r) { return new Date(r.time).toLocaleString(); } }),
        col('user', 'User'), col('action', 'Action'), col('module', 'Module'), col('detail', 'Detail')],
      filters: [{ key: 'action', label: 'Action', options: staticOpts(['Create', 'Update', 'Delete', 'Cancel', 'Reverse', 'Import']) }],
      search: ['detail', 'user', 'module'],
      note: 'The audit log records every change automatically and cannot be edited.' },

    { key: 'notifications', name: 'Notifications', group: 'Admin',
      fields: [fld('title', 'Title'), { key: 'body', label: 'Message', type: 'textarea' },
        fld('audience', 'Audience', 'select', { options: staticOpts(['All', 'Waiter', 'Kitchen', 'Cashier']) }), fld('date', 'Date', 'date')],
      columns: [col('title', 'Title'), col('audience', 'Audience'), col('date', 'Date')],
      filters: [{ key: 'audience', label: 'Audience', options: staticOpts(['All', 'Waiter', 'Kitchen', 'Cashier']) }], search: ['title', 'body'] },

    { key: 'messages', name: 'Contact Messages', group: 'Admin',
      fields: [fld('name', 'Name'), { key: 'email', label: 'Email', type: 'email', required: true }, fld('subject', 'Subject'),
        { key: 'body', label: 'Message', type: 'textarea' }, fld('status', 'Status', 'select', { options: staticOpts(['New', 'Read', 'Closed']) })],
      columns: [col('date', 'Date'), col('name', 'Name'), col('subject', 'Subject'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'New' ? 'badge-info' : 'badge-success') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['New', 'Read', 'Closed']) }], search: ['name', 'subject', 'body'] },

    { key: 'tenants', name: 'Tenants', group: 'SaaS',
      fields: [fld('name', 'Restaurant name'), fld('plan', 'Plan', 'select', { options: staticOpts(['Basic', 'Pro']) }),
        fld('domain', 'Sub-domain'), fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Trial', 'Suspended']) })],
      columns: [col('name', 'Restaurant'), col('plan', 'Plan'), col('domain', 'Domain'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Active', 'Trial', 'Suspended']) }], search: ['name', 'domain'] },

    { key: 'plans', name: 'Plans', group: 'SaaS',
      fields: [fld('name', 'Name'), fld('price', 'Price (PKR)', 'number', { min: 0 }), fld('period', 'Period', 'select', { options: staticOpts(['month', 'year']) }),
        fld('maxTables', 'Max tables', 'number', { min: 1 }), { key: 'features', label: 'Features', type: 'textarea', required: false }],
      columns: [col('name', 'Name'), col('price', 'Price', { num: true, fmt: function (r) { return D.pkr(r.price) + ' / ' + r.period; } }),
        col('maxTables', 'Max tables', { num: true }), col('features', 'Features')],
      filters: [], search: ['name', 'features'] },

    { key: 'subscriptions', name: 'Subscriptions', group: 'SaaS', protected: true,
      fields: [fld('tenantId', 'Tenant', 'select', { options: tenants }), fld('planId', 'Plan', 'select', { options: plans }),
        fld('startDate', 'Start date', 'date')],
      columns: [col('tenantId', 'Tenant', { fmt: function (r) { return D.tenantName(r.tenantId); } }),
        col('planId', 'Plan', { fmt: function (r) { return D.planName(r.planId); } }), col('startDate', 'Start date'),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [], search: [] },

    { key: 'subPayments', name: 'Subscription Payments', group: 'SaaS', protected: true, reverseVerb: 'Reverse',
      fields: [fld('subscriptionId', 'Subscription', 'select', { options: subs }), fld('amount', 'Amount (PKR)', 'number', { min: 1 }),
        fld('date', 'Date', 'date'), fld('method', 'Method', 'select', { options: staticOpts(['Cash', 'Bank Transfer', 'Card']) })],
      columns: [col('date', 'Date'), col('subscriptionId', 'Subscription', { fmt: function (r) { var s = D.get('subscriptions', r.subscriptionId); return s ? D.tenantName(s.tenantId) : '—'; } }),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }), col('method', 'Method'),
        col('status', 'Status', { fmt: statusBadge })],
      filters: [], search: [] }
  ];

  function get(key) { return REGISTRY.find(function (m) { return m.key === key; }) || null; }
  global.CamporaRegistry = { all: REGISTRY, get: get };
})(window);