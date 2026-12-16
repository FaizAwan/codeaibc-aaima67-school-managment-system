// Describes all 33 modules: sidebar group, form fields, table columns, filters.
// The generic engine in modules.js renders any module from these definitions.
(function (global) {
  'use strict';
  var D = global.CamporaData;

  function opts(listFn, labelFn) {
    return function () { return listFn().map(function (r) { return { value: r.id, label: labelFn(r) }; }); };
  }
  var students = opts(function () { return D.list('students'); }, function (s) { return s.firstName + ' ' + s.lastName; });
  var classes = opts(function () { return D.list('classes'); }, function (c) { return c.name; });
  var subjects = opts(function () { return D.list('subjects'); }, function (s) { return s.name; });
  var teachers = opts(function () { return D.list('teachers'); }, function (t) { return t.name; });
  var exams = opts(function () { return D.list('exams'); }, function (e) { return e.name; });
  var challans = opts(function () { return D.list('feeChallans'); }, function (c) { return c.challanNo; });
  var tenants = opts(function () { return D.list('tenants'); }, function (t) { return t.name; });
  var plans = opts(function () { return D.list('plans'); }, function (p) { return p.name + ' - PKR ' + p.price; });
  var subs = opts(function () { return D.list('subscriptions'); }, function (s) { return D.tenantName(s.tenantId) + ' (' + D.planName(s.planId) + ')'; });
  var staticOpts = function (arr) { return arr.map(function (v) { return { value: v, label: v }; }); };

  function col(key, label, extra) { return Object.assign({ key: key, label: label, sortable: true }, extra || {}); }
  function fld(key, label, type, extra) { return Object.assign({ key: key, label: label, type: type || 'text', required: true }, extra || {}); }

  var REGISTRY = [
    { key: 'students', name: 'Students', group: 'People',
      fields: [fld('firstName', 'First name'), fld('lastName', 'Last name'), fld('classId', 'Class', 'select', { options: classes }),
        fld('gender', 'Gender', 'select', { options: staticOpts(['Male', 'Female']) }), fld('dob', 'Date of birth', 'date'),
        fld('guardian', 'Guardian name'), fld('phone', 'Phone'), fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Inactive']) })],
      columns: [col('name', 'Student', { get: function (r) { return r.firstName + ' ' + r.lastName; }, fmt: function (r) { return D.studentName(r.id); } }),
        col('classId', 'Class', { fmt: function (r) { return D.className(r.classId); } }),
        col('guardian', 'Guardian'), col('phone', 'Phone'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'classId', label: 'Class', options: classes }, { key: 'status', label: 'Status', options: staticOpts(['Active', 'Inactive']) }],
      search: ['firstName', 'lastName', 'guardian', 'phone'] },

    { key: 'parents', name: 'Parents', group: 'People',
      fields: [fld('name', 'Name'), fld('studentId', 'Student', 'select', { options: students }), fld('relation', 'Relation', 'select', { options: staticOpts(['Father', 'Mother', 'Guardian']) }),
        fld('phone', 'Phone'), { key: 'email', label: 'Email', type: 'email', required: true }, fld('occupation', 'Occupation')],
      columns: [col('name', 'Name'), col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }),
        col('relation', 'Relation'), col('phone', 'Phone'), col('email', 'Email')],
      filters: [], search: ['name', 'email', 'phone'] },

    { key: 'admissions', name: 'Admissions', group: 'People',
      fields: [fld('studentName', 'Applicant name'), fld('classApplied', 'Class applied for'), fld('guardian', 'Guardian'), fld('phone', 'Phone'),
        fld('date', 'Application date', 'date'), fld('status', 'Status', 'select', { options: staticOpts(['Pending', 'Approved', 'Rejected']) }), { key: 'notes', label: 'Notes', type: 'textarea', required: false }],
      columns: [col('studentName', 'Applicant'), col('classApplied', 'Class'), col('guardian', 'Guardian'), col('date', 'Date'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Approved' ? 'badge-success' : r.status === 'Rejected' ? 'badge-danger' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Pending', 'Approved', 'Rejected']) }], search: ['studentName', 'guardian', 'phone'] },

    { key: 'teachers', name: 'Teachers', group: 'People',
      fields: [fld('name', 'Name'), { key: 'email', label: 'Email', type: 'email', required: true }, fld('phone', 'Phone'),
        fld('subjectId', 'Main subject', 'select', { options: subjects, required: false }),
        fld('role', 'Role', 'select', { options: staticOpts(['Teacher', 'Staff']) }), fld('salary', 'Monthly salary (PKR)', 'number', { min: 0 })],
      columns: [col('name', 'Name'), col('email', 'Email'), col('subjectId', 'Subject', { fmt: function (r) { return D.subjectName(r.subjectId); } }),
        col('role', 'Role'), col('salary', 'Salary', { num: true, fmt: function (r) { return D.pkr(r.salary); } })],
      filters: [{ key: 'role', label: 'Role', options: staticOpts(['Teacher', 'Staff']) }], search: ['name', 'email', 'phone'] },

    { key: 'users', name: 'Users & Roles', group: 'People',
      fields: [fld('name', 'Name'), { key: 'email', label: 'Email', type: 'email', required: true },
        fld('role', 'Role', 'select', { options: staticOpts(['Administrator', 'Teacher', 'Student', 'Parent']) }),
        fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Inactive']) })],
      columns: [col('name', 'Name'), col('email', 'Email'), col('role', 'Role'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      note: 'Demo only: passwords are sample data, never real ones.',
      filters: [{ key: 'role', label: 'Role', options: staticOpts(['Administrator', 'Teacher', 'Student', 'Parent']) }], search: ['name', 'email'] },

    { key: 'classes', name: 'Classes & Sections', group: 'Academics',
      fields: [fld('name', 'Name'), fld('level', 'Level'), fld('room', 'Room'), fld('teacherId', 'Class teacher', 'select', { options: teachers })],
      columns: [col('name', 'Name'), col('level', 'Level'), col('room', 'Room'), col('teacherId', 'Teacher', { fmt: function (r) { return D.teacherName(r.teacherId); } })],
      filters: [{ key: 'level', label: 'Level', options: function () { return staticOpts(Array.from(new Set(D.list('classes').map(function (c) { return c.level; })))); } }], search: ['name', 'level', 'room'] },

    { key: 'subjects', name: 'Subjects', group: 'Academics',
      fields: [fld('name', 'Name'), fld('code', 'Code')],
      columns: [col('name', 'Name'), col('code', 'Code')], filters: [], search: ['name', 'code'] },

    { key: 'timetable', name: 'Timetable', group: 'Academics',
      fields: [fld('classId', 'Class', 'select', { options: classes }), fld('day', 'Day', 'select', { options: staticOpts(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) }),
        fld('period', 'Period', 'select', { options: staticOpts(['08:30', '09:30', '10:45', '11:45', '13:00']) }),
        fld('subjectId', 'Subject', 'select', { options: subjects }), fld('teacherId', 'Teacher', 'select', { options: teachers })],
      columns: [col('classId', 'Class', { fmt: function (r) { return D.className(r.classId); } }), col('day', 'Day'), col('period', 'Period'),
        col('subjectId', 'Subject', { fmt: function (r) { return D.subjectName(r.subjectId); } }), col('teacherId', 'Teacher', { fmt: function (r) { return D.teacherName(r.teacherId); } })],
      filters: [{ key: 'classId', label: 'Class', options: classes }, { key: 'day', label: 'Day', options: staticOpts(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) }],
      search: [] },

    { key: 'homework', name: 'Homework', group: 'Academics',
      fields: [fld('classId', 'Class', 'select', { options: classes }), fld('subjectId', 'Subject', 'select', { options: subjects }),
        fld('title', 'Title'), fld('details', 'Details', 'textarea', { required: false }), fld('assignedDate', 'Assigned on', 'date'), fld('dueDate', 'Due date', 'date')],
      columns: [col('title', 'Title'), col('classId', 'Class', { fmt: function (r) { return D.className(r.classId); } }),
        col('subjectId', 'Subject', { fmt: function (r) { return D.subjectName(r.subjectId); } }), col('dueDate', 'Due date')],
      filters: [{ key: 'classId', label: 'Class', options: classes }], search: ['title', 'details'] },

    { key: 'exams', name: 'Exams', group: 'Academics',
      fields: [fld('name', 'Name'), fld('term', 'Term', 'select', { options: staticOpts(['Term 1', 'Term 2', 'Final']) }),
        fld('date', 'Date', 'date'), fld('status', 'Status', 'select', { options: staticOpts(['Scheduled', 'Completed']) })],
      columns: [col('name', 'Name'), col('term', 'Term'), col('date', 'Date'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Completed' ? 'badge-success' : 'badge-info') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Scheduled', 'Completed']) }], search: ['name'] },

    { key: 'marks', name: 'Marks & Results', group: 'Academics',
      fields: [fld('studentId', 'Student', 'select', { options: students }), fld('examId', 'Exam', 'select', { options: exams }),
        fld('subjectId', 'Subject', 'select', { options: subjects }), fld('marks', 'Marks obtained', 'number', { min: 0 }), fld('max', 'Total marks', 'number', { min: 1 })],
      columns: [col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }),
        col('subjectId', 'Subject', { fmt: function (r) { return D.subjectName(r.subjectId); } }),
        col('marks', 'Marks', { num: true, fmt: function (r) { return r.marks + ' / ' + r.max; } }),
        col('percent', 'Percent', { num: true, get: function (r) { return D.markPercent(r); }, fmt: function (r) { var p = D.markPercent(r); return p + '% ' + D.grade(p); } })],
      filters: [{ key: 'examId', label: 'Exam', options: exams }, { key: 'subjectId', label: 'Subject', options: subjects }], search: [] },

    { key: 'studentAttendance', name: 'Student Attendance', group: 'Attendance',
      fields: [fld('studentId', 'Student', 'select', { options: students }), fld('classId', 'Class', 'select', { options: classes }), fld('date', 'Date', 'date'),
        fld('status', 'Status', 'select', { options: staticOpts(['Present', 'Late', 'Absent']) })],
      columns: [col('date', 'Date'), col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }),
        col('classId', 'Class', { fmt: function (r) { return D.className(r.classId); } }),
        col('status', 'Status', { fmt: function (r) { var c = r.status === 'Present' ? 'badge-success' : r.status === 'Late' ? 'badge-warning' : 'badge-danger'; return '<span class="badge ' + c + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'classId', label: 'Class', options: classes }, { key: 'status', label: 'Status', options: staticOpts(['Present', 'Late', 'Absent']) }],
      search: [] },

    { key: 'staffAttendance', name: 'Staff Attendance', group: 'Attendance',
      fields: [fld('teacherId', 'Staff member', 'select', { options: teachers }), fld('date', 'Date', 'date'),
        fld('status', 'Status', 'select', { options: staticOpts(['Present', 'Late', 'Absent']) })],
      columns: [col('date', 'Date'), col('teacherId', 'Staff', { fmt: function (r) { return D.teacherName(r.teacherId); } }),
        col('status', 'Status', { fmt: function (r) { var c = r.status === 'Present' ? 'badge-success' : r.status === 'Late' ? 'badge-warning' : 'badge-danger'; return '<span class="badge ' + c + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Present', 'Late', 'Absent']) }], search: [] },

    { key: 'feeStructures', name: 'Fee Structures', group: 'Finance',
      fields: [fld('name', 'Name'), fld('classId', 'Applies to class', 'select', { options: classes, required: false }),
        fld('amount', 'Amount (PKR)', 'number', { min: 0 }), fld('frequency', 'Frequency', 'select', { options: staticOpts(['Monthly', 'One-time']) })],
      columns: [col('name', 'Name'), col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }), col('frequency', 'Frequency')],
      filters: [{ key: 'frequency', label: 'Frequency', options: staticOpts(['Monthly', 'One-time']) }], search: ['name'] },

    { key: 'feeChallans', name: 'Fee Challans', group: 'Finance', protected: true,
      fields: [fld('challanNo', 'Challan No.'), fld('studentId', 'Student', 'select', { options: students }), fld('month', 'Month (YYYY-MM)'),
        fld('tuition', 'Tuition (PKR)', 'number', { min: 0 }), fld('transport', 'Transport (PKR)', 'number', { min: 0, required: false }), fld('other', 'Other (PKR)', 'number', { min: 0, required: false })],
      columns: [col('challanNo', 'Challan No.'), col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }), col('month', 'Month'),
        col('total', 'Total', { num: true, get: function (r) { return D.challanTotal(r); }, fmt: function (r) { return D.pkr(D.challanTotal(r)); } }),
        col('paid', 'Paid', { num: true, get: function (r) { return D.challanPaid(r.id); }, fmt: function (r) { return D.pkr(D.challanPaid(r.id)); } }),
        col('status', 'Status', { fmt: function (r) { var t = D.challanTotal(r), p = D.challanPaid(r.id); var s = r.status !== 'Active' ? r.status : (p >= t ? 'Paid' : p > 0 ? 'Partial' : 'Unpaid'); var c = s === 'Paid' ? 'badge-success' : s === 'Partial' ? 'badge-warning' : s === 'Active' ? 'badge-info' : 'badge-danger'; return '<span class="badge ' + c + '">' + s + '</span>'; } })],
      filters: [], search: ['challanNo', 'month'],
      detail: function (r) { return '<dt>Total</dt><dd>' + D.pkr(D.challanTotal(r)) + '</dd><dt>Paid</dt><dd>' + D.pkr(D.challanPaid(r.id)) + '</dd><dt>Outstanding</dt><dd>' + D.pkr(Math.max(0, D.challanTotal(r) - D.challanPaid(r.id))) + '</dd><dt>Discount</dt><dd>' + D.pkr(D.studentDiscount(r.studentId)) + '</dd>'; } },

    { key: 'feePayments', name: 'Fee Payments', group: 'Finance', protected: true, reverseVerb: 'Reverse',
      fields: [fld('challanId', 'Challan', 'select', { options: challans }), fld('studentId', 'Student', 'select', { options: students }),
        fld('amount', 'Amount (PKR)', 'number', { min: 1 }), fld('date', 'Date', 'date'),
        fld('method', 'Method', 'select', { options: staticOpts(['Cash', 'Bank Transfer', 'Card']) })],
      columns: [col('date', 'Date'), col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }), col('method', 'Method'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-danger') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'method', label: 'Method', options: staticOpts(['Cash', 'Bank Transfer', 'Card']) }], search: [] },

    { key: 'scholarships', name: 'Scholarships', group: 'Finance',
      fields: [fld('studentId', 'Student', 'select', { options: students }), fld('name', 'Name'), fld('type', 'Type', 'select', { options: staticOpts(['Scholarship', 'Discount']) }),
        fld('percent', 'Percent', 'number', { min: 0, required: false }), fld('amount', 'Amount (PKR)', 'number', { min: 0 }), { key: 'notes', label: 'Notes', type: 'textarea', required: false }],
      columns: [col('name', 'Name'), col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }), col('type', 'Type'),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } })],
      filters: [{ key: 'type', label: 'Type', options: staticOpts(['Scholarship', 'Discount']) }], search: ['name'] },

    { key: 'expenses', name: 'Expenses', group: 'Finance', protected: true,
      fields: [fld('title', 'Title'), fld('category', 'Category', 'select', { options: staticOpts(['Utilities', 'Academic', 'Transport', 'Admin', 'Maintenance']) }),
        fld('amount', 'Amount (PKR)', 'number', { min: 1 }), fld('date', 'Date', 'date')],
      columns: [col('date', 'Date'), col('title', 'Title'), col('category', 'Category'),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-danger') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'category', label: 'Category', options: staticOpts(['Utilities', 'Academic', 'Transport', 'Admin', 'Maintenance']) }], search: ['title'] },

    { key: 'payroll', name: 'Payroll', group: 'Finance', protected: true,
      fields: [fld('teacherId', 'Staff member', 'select', { options: teachers }), fld('month', 'Month (YYYY-MM)'),
        fld('basic', 'Basic (PKR)', 'number', { min: 0 }), fld('allowances', 'Allowances (PKR)', 'number', { min: 0, required: false }),
        fld('deduction', 'Deduction (PKR)', 'number', { min: 0, required: false }), fld('date', 'Paid date', 'date')],
      columns: [col('teacherId', 'Staff', { fmt: function (r) { return D.teacherName(r.teacherId); } }), col('month', 'Month'),
        col('net', 'Net pay', { num: true, get: function (r) { return (+r.basic || 0) + (+r.allowances || 0) - (+r.deduction || 0); }, fmt: function (r) { return D.pkr((+r.basic || 0) + (+r.allowances || 0) - (+r.deduction || 0)); } }),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-danger') + '">' + r.status + '</span>'; } })],
      filters: [], search: ['month'] },

    { key: 'library', name: 'Library Books', group: 'Operations',
      fields: [fld('title', 'Title'), fld('author', 'Author'), fld('category', 'Category', 'select', { options: staticOpts(['Science', 'Fiction', 'History', 'Computer', 'Literature', 'Geography']) }),
        fld('status', 'Status', 'select', { options: staticOpts(['Available', 'Issued']) }), fld('copies', 'Copies', 'number', { min: 1 })],
      columns: [col('title', 'Title'), col('author', 'Author'), col('category', 'Category'), col('copies', 'Copies', { num: true }),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Available' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Available', 'Issued']) }], search: ['title', 'author'] },

    { key: 'transport', name: 'Transport Routes', group: 'Operations',
      fields: [fld('routeName', 'Route name'), fld('vehicle', 'Vehicle'), fld('driver', 'Driver'), fld('phone', 'Driver phone'),
        fld('stops', 'Stops', 'number', { min: 0, required: false }), fld('fare', 'Monthly fare (PKR)', 'number', { min: 0 })],
      columns: [col('routeName', 'Route'), col('vehicle', 'Vehicle'), col('driver', 'Driver'), col('stops', 'Stops', { num: true }),
        col('fare', 'Fare', { num: true, fmt: function (r) { return D.pkr(r.fare); } })],
      filters: [], search: ['routeName', 'vehicle', 'driver'] },

    { key: 'hostel', name: 'Hostel', group: 'Operations',
      fields: [fld('roomNo', 'Room No.'), fld('type', 'Type', 'select', { options: staticOpts(['Boys', 'Girls']) }), fld('capacity', 'Capacity', 'number', { min: 1 }),
        fld('occupied', 'Occupied', 'number', { min: 0 }), fld('warden', 'Warden')],
      columns: [col('roomNo', 'Room'), col('type', 'Type'), col('capacity', 'Capacity', { num: true }), col('occupied', 'Occupied', { num: true }), col('warden', 'Warden')],
      filters: [{ key: 'type', label: 'Type', options: staticOpts(['Boys', 'Girls']) }], search: ['roomNo', 'warden'] },

    { key: 'certificates', name: 'Certificates', group: 'Operations',
      fields: [fld('studentId', 'Student', 'select', { options: students }), fld('type', 'Type', 'select', { options: staticOpts(['Character Certificate', 'Leaving Certificate', 'Bonafide Certificate']) }),
        fld('issueDate', 'Issue date', 'date'), fld('status', 'Status', 'select', { options: staticOpts(['Pending', 'Issued']) })],
      columns: [col('studentId', 'Student', { fmt: function (r) { return D.studentName(r.studentId); } }), col('type', 'Type'), col('issueDate', 'Issue date'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Issued' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'type', label: 'Type', options: staticOpts(['Character Certificate', 'Leaving Certificate', 'Bonafide Certificate']) }], search: [] },

    { key: 'events', name: 'Events & Notices', group: 'Operations',
      fields: [fld('title', 'Title'), fld('date', 'Date', 'date'), fld('audience', 'Audience', 'select', { options: staticOpts(['All', 'Students', 'Parents', 'Teachers']) }),
        { key: 'details', label: 'Details', type: 'textarea', required: false }],
      columns: [col('title', 'Title'), col('date', 'Date'), col('audience', 'Audience')],
      filters: [{ key: 'audience', label: 'Audience', options: staticOpts(['All', 'Students', 'Parents', 'Teachers']) }], search: ['title', 'details'] },

    { key: 'notifications', name: 'Notifications', group: 'Operations',
      fields: [fld('title', 'Title'), { key: 'body', label: 'Message', type: 'textarea' }, fld('audience', 'Audience', 'select', { options: staticOpts(['All', 'Students', 'Parents', 'Teachers']) }), fld('date', 'Date', 'date')],
      columns: [col('title', 'Title'), col('audience', 'Audience'), col('date', 'Date')],
      filters: [{ key: 'audience', label: 'Audience', options: staticOpts(['All', 'Students', 'Parents', 'Teachers']) }], search: ['title', 'body'] },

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

    { key: 'messages', name: 'Contact Messages', group: 'Admin',
      fields: [fld('name', 'Name'), { key: 'email', label: 'Email', type: 'email', required: true }, fld('subject', 'Subject'),
        { key: 'body', label: 'Message', type: 'textarea' }, fld('status', 'Status', 'select', { options: staticOpts(['New', 'Read', 'Closed']) })],
      columns: [col('date', 'Date'), col('name', 'Name'), col('subject', 'Subject'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'New' ? 'badge-info' : 'badge-success') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['New', 'Read', 'Closed']) }], search: ['name', 'subject', 'body'] },

    { key: 'tenants', name: 'Tenants', group: 'SaaS',
      fields: [fld('name', 'School name'), fld('plan', 'Plan', 'select', { options: staticOpts(['Basic', 'Pro']) }),
        fld('domain', 'Sub-domain'), fld('status', 'Status', 'select', { options: staticOpts(['Active', 'Trial', 'Suspended']) })],
      columns: [col('name', 'School'), col('plan', 'Plan'), col('domain', 'Domain'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-warning') + '">' + r.status + '</span>'; } })],
      filters: [{ key: 'status', label: 'Status', options: staticOpts(['Active', 'Trial', 'Suspended']) }], search: ['name', 'domain'] },

    { key: 'plans', name: 'Plans', group: 'SaaS',
      fields: [fld('name', 'Name'), fld('price', 'Price (PKR)', 'number', { min: 0 }), fld('period', 'Period', 'select', { options: staticOpts(['month', 'year']) }),
        fld('maxStudents', 'Max students', 'number', { min: 1 }), { key: 'features', label: 'Features', type: 'textarea', required: false }],
      columns: [col('name', 'Name'), col('price', 'Price', { num: true, fmt: function (r) { return D.pkr(r.price) + ' / ' + r.period; } }),
        col('maxStudents', 'Max students', { num: true }), col('features', 'Features')],
      filters: [], search: ['name', 'features'] },

    { key: 'subscriptions', name: 'Subscriptions', group: 'SaaS', protected: true,
      fields: [fld('tenantId', 'Tenant', 'select', { options: tenants }), fld('planId', 'Plan', 'select', { options: plans }),
        fld('startDate', 'Start date', 'date')],
      columns: [col('tenantId', 'Tenant', { fmt: function (r) { return D.tenantName(r.tenantId); } }),
        col('planId', 'Plan', { fmt: function (r) { return D.planName(r.planId); } }), col('startDate', 'Start date'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-danger') + '">' + r.status + '</span>'; } })],
      filters: [], search: [] },

    { key: 'subPayments', name: 'Subscription Payments', group: 'SaaS', protected: true, reverseVerb: 'Reverse',
      fields: [fld('subscriptionId', 'Subscription', 'select', { options: subs }), fld('amount', 'Amount (PKR)', 'number', { min: 1 }),
        fld('date', 'Date', 'date'), fld('method', 'Method', 'select', { options: staticOpts(['Cash', 'Bank Transfer', 'Card']) })],
      columns: [col('date', 'Date'), col('subscriptionId', 'Subscription', { fmt: function (r) { var s = D.get('subscriptions', r.subscriptionId); return s ? D.tenantName(s.tenantId) : '—'; } }),
        col('amount', 'Amount', { num: true, fmt: function (r) { return D.pkr(r.amount); } }), col('method', 'Method'),
        col('status', 'Status', { fmt: function (r) { return '<span class="badge ' + (r.status === 'Active' ? 'badge-success' : 'badge-danger') + '">' + r.status + '</span>'; } })],
      filters: [], search: [] }
  ];

  function get(key) { return REGISTRY.find(function (m) { return m.key === key; }) || null; }
  global.CamporaRegistry = { all: REGISTRY, get: get };
})(window);