// Campora data layer (v2). Single source of truth for every module.
// Replace this file's internals with API calls later; screens keep calling
// list/get/create/update/remove and never touch localStorage directly.
(function (global) {
  'use strict';
  var KEY = 'campora.data.v2';
  var SESSION_KEY = 'campora.session';

  // Money records can never be deleted, only cancelled/reversed with a reason.
  var PROTECTED = ['feeChallans', 'feePayments', 'expenses', 'payroll', 'subscriptions', 'subPayments'];
  var READONLY = ['audit'];

  function uid(p) { return (p || 'r') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var c = new Date(d); c.setDate(c.getDate() + n); return c; }
  function schoolDays(back) { // last N weekdays including today if weekday
    var out = [], d = new Date();
    while (out.length < back) {
      if (d.getDay() !== 0 && d.getDay() !== 6) out.push(iso(d));
      d = addDays(d, -1);
    }
    return out.reverse();
  }

  function seed() {
    var today = new Date();
    var d0 = iso(today);

    var classes = [
      { id: 'c1', name: 'Grade 6 - A', level: 'Grade 6', room: 'Room 101', teacherId: 't1' },
      { id: 'c2', name: 'Grade 7 - A', level: 'Grade 7', room: 'Room 102', teacherId: 't2' },
      { id: 'c3', name: 'Grade 8 - A', level: 'Grade 8', room: 'Room 201', teacherId: 't3' },
      { id: 'c4', name: 'Grade 9 - A', level: 'Grade 9', room: 'Room 202', teacherId: 't4' },
      { id: 'c5', name: 'Grade 10 - A', level: 'Grade 10', room: 'Lab 1', teacherId: 't5' },
      { id: 'c6', name: 'Grade 10 - B', level: 'Grade 10', room: 'Room 301', teacherId: 't6' }
    ];
    var subjects = [
      { id: 's1', name: 'Mathematics', code: 'MATH' }, { id: 's2', name: 'English', code: 'ENG' },
      { id: 's3', name: 'Science', code: 'SCI' }, { id: 's4', name: 'History', code: 'HIST' },
      { id: 's5', name: 'Computer Science', code: 'CS' }, { id: 's6', name: 'Islamiat', code: 'ISL' },
      { id: 's7', name: 'Urdu', code: 'URD' }, { id: 's8', name: 'Art', code: 'ART' }
    ];
    var teachers = [
      { id: 't1', name: 'Helen Carter', email: 'h.carter@campora.demo', phone: '0300-1110101', subjectId: 's1', role: 'Teacher', salary: 65000 },
      { id: 't2', name: 'David Osei', email: 'd.osei@campora.demo', phone: '0300-1110102', subjectId: 's2', role: 'Teacher', salary: 60000 },
      { id: 't3', name: 'Ana Lima', email: 'a.lima@campora.demo', phone: '0300-1110103', subjectId: 's3', role: 'Teacher', salary: 70000 },
      { id: 't4', name: 'Tom Reid', email: 't.reid@campora.demo', phone: '0300-1110104', subjectId: 's4', role: 'Teacher', salary: 55000 },
      { id: 't5', name: 'Priya Nair', email: 'p.nair@campora.demo', phone: '0300-1110105', subjectId: 's5', role: 'Teacher', salary: 80000 },
      { id: 't6', name: 'Luis Fernandez', email: 'l.fernandez@campora.demo', phone: '0300-1110106', subjectId: 's1', role: 'Teacher', salary: 62000 },
      { id: 't7', name: 'Grace Kim', email: 'g.kim@campora.demo', phone: '0300-1110107', subjectId: '', role: 'Staff', salary: 45000 },
      { id: 't8', name: 'Samuel Ade', email: 's.ade@campora.demo', phone: '0300-1110108', subjectId: 's8', role: 'Teacher', salary: 50000 }
    ];
    var fn = ['Ayesha', 'Bilal', 'Chloe', 'Danish', 'Elena', 'Faisal', 'Grace', 'Hina', 'Imran', 'Javeria', 'Kiran', 'Liam', 'Mahnoor', 'Noah', 'Olivia', 'Parvez', 'Qudsia', 'Raza', 'Sana', 'Tariq', 'Umar', 'Vera', 'Waqas', 'Zara'];
    var ln = ['Adams', 'Bashir', 'Chen', 'Dawood', 'Evans', 'Farooq', 'Gilani', 'Hussain', 'Iqbal', 'Jan', 'Khan', 'Lodhi'];
    var students = [];
    for (var i = 0; i < 24; i++) {
      students.push({
        id: 'st' + (i + 1), firstName: fn[i % fn.length], lastName: ln[(i * 5) % ln.length],
        classId: classes[i % classes.length].id, gender: i % 2 ? 'Male' : 'Female',
        dob: (2009 + (i % 4)) + '-' + pad((i % 9) + 1) + '-1' + (i % 9),
        guardian: 'Mr./Ms. ' + ln[(i * 5) % ln.length], phone: '0321-2' + pad(20000 + i * 37).slice(1),
        status: i % 12 === 0 ? 'Inactive' : 'Active', admissionDate: iso(addDays(today, -300 + i * 9))
      });
    }
    var parents = [];
    for (var p = 0; p < 12; p++) {
      var st = students[p * 2];
      parents.push({
        id: 'p' + (p + 1), name: st.guardian, studentId: st.id, relation: 'Father',
        phone: st.phone, email: 'parent' + (p + 1) + '@campora.demo', occupation: ['Engineer', 'Doctor', 'Shopkeeper', 'Teacher'][p % 4]
      });
    }
    var admissions = [
      { id: 'ad1', studentName: 'Mariam Tariq', classApplied: 'Grade 6', guardian: 'Tariq Mehmood', phone: '0333-1010101', date: iso(addDays(today, -6)), status: 'Pending', notes: 'Transfer from another school.' },
      { id: 'ad2', studentName: 'Hassan Raza', classApplied: 'Grade 8', guardian: 'Raza Abid', phone: '0333-1010102', date: iso(addDays(today, -4)), status: 'Approved', notes: '' },
      { id: 'ad3', studentName: 'Fatima Noor', classApplied: 'Grade 7', guardian: 'Noor Alam', phone: '0333-1010103', date: iso(addDays(today, -2)), status: 'Pending', notes: 'Sibling discount requested.' },
      { id: 'ad4', studentName: 'Ali Hamza', classApplied: 'Grade 9', guardian: 'Hamza Iqbal', phone: '0333-1010104', date: d0, status: 'Rejected', notes: 'No seats available.' }
    ];
    var days = schoolDays(10);
    var studentAttendance = [];
    days.forEach(function (day, di) {
      students.forEach(function (st, si) {
        var r = (si * 7 + di * 13) % 20;
        studentAttendance.push({ id: uid('sa'), studentId: st.id, classId: st.classId, date: day, status: r < 16 ? 'Present' : (r < 18 ? 'Late' : 'Absent') });
      });
    });
    var staffAttendance = [];
    days.forEach(function (day, di) {
      teachers.forEach(function (t, ti) {
        var r = (ti * 5 + di * 11) % 15;
        staffAttendance.push({ id: uid('ta'), teacherId: t.id, date: day, status: r < 12 ? 'Present' : (r < 14 ? 'Late' : 'Absent') });
      });
    });
    var homework = [];
    classes.forEach(function (c, ci) {
      subjects.slice(0, 4).forEach(function (s, si) {
        homework.push({ id: uid('hw'), classId: c.id, subjectId: s.id, title: s.name + ' worksheet ' + (ci + 1), dueDate: iso(addDays(today, 2 + si)), assignedDate: iso(addDays(today, -1 - si)), details: 'Complete exercises from chapter ' + (ci + 2) + '.' });
      });
    });
    var exams = [
      { id: 'e1', name: 'Mid-Term 2025', date: iso(addDays(today, -35)), term: 'Term 1', status: 'Completed' },
      { id: 'e2', name: 'Final Term 2025', date: iso(addDays(today, 28)), term: 'Term 2', status: 'Scheduled' },
      { id: 'e3', name: 'Science Quiz', date: iso(addDays(today, 7)), term: 'Term 2', status: 'Scheduled' }
    ];
    var marks = [];
    students.forEach(function (st, si) {
      subjects.slice(0, 4).forEach(function (s, sj) {
        marks.push({ id: uid('mk'), studentId: st.id, examId: 'e1', subjectId: s.id, marks: 45 + ((si * 11 + sj * 17) % 51), max: 100 });
      });
    });
    var feeStructures = [
      { id: 'fs1', name: 'Tuition (monthly)', classId: '', amount: 8500, frequency: 'Monthly' },
      { id: 'fs2', name: 'Transport (monthly)', classId: '', amount: 2500, frequency: 'Monthly' },
      { id: 'fs3', name: 'Exam fee (term)', classId: '', amount: 3000, frequency: 'One-time' },
      { id: 'fs4', name: 'Lab fee (Grade 9-10)', classId: 'c4', amount: 1500, frequency: 'Monthly' }
    ];
    var month = d0.slice(0, 7);
    var feeChallans = students.map(function (st, i) {
      var tuition = 8500, transport = i % 3 === 0 ? 2500 : 0;
      return { id: 'ch' + (i + 1), challanNo: 'CH-' + month.replace('-', '') + '-' + pad(i + 1), studentId: st.id, month: month, tuition: tuition, transport: transport, other: 0, status: 'Active', reason: '' };
    });
    var feePayments = [];
    students.forEach(function (st, i) {
      if (i % 4 !== 0) {
        feePayments.push({ id: uid('fp'), challanId: 'ch' + (i + 1), studentId: st.id, amount: 8500 + (i % 3 === 0 ? 2500 : 0), date: iso(addDays(today, -12 + (i % 8))), method: 'Bank Transfer', status: 'Active', reason: '' });
      } else if (i % 8 === 0) {
        feePayments.push({ id: uid('fp'), challanId: 'ch' + (i + 1), studentId: st.id, amount: 5000, date: iso(addDays(today, -5)), method: 'Cash', status: 'Active', reason: '' });
      }
    });
    var scholarships = [
      { id: 'sc1', studentId: 'st3', name: 'Merit scholarship', type: 'Scholarship', percent: 50, amount: 4250, notes: 'Top position in mid-term.' },
      { id: 'sc2', studentId: 'st11', name: 'Sibling discount', type: 'Discount', percent: 10, amount: 850, notes: 'Two children enrolled.' },
      { id: 'sc3', studentId: 'st19', name: 'Need-based waiver', type: 'Scholarship', percent: 25, amount: 2125, notes: '' }
    ];
    var library = [
      ['lb1', 'Physics Matters', 'Science', 'Available', 4], ['lb2', 'A Tale of Two Cities', 'Fiction', 'Issued', 2],
      ['lb3', 'Pakistan: A History', 'History', 'Available', 3], ['lb4', 'Python Basics', 'Computer', 'Issued', 1],
      ['lb5', 'Urdu Adab', 'Literature', 'Available', 5], ['lb6', 'World Atlas', 'Geography', 'Available', 2]
    ].map(function (b) { return { id: b[0], title: b[1], category: b[2], status: b[3], copies: b[4], author: 'Sample Author' }; });
    var transport = [
      { id: 'tr1', routeName: 'Route A - Gulberg', vehicle: 'Van - LEA 1234', stops: 8, fare: 2500, driver: 'Rashid', phone: '0300-5550101' },
      { id: 'tr2', routeName: 'Route B - Model Town', vehicle: 'Bus - LEA 5678', stops: 12, fare: 2500, driver: 'Nasir', phone: '0300-5550102' },
      { id: 'tr3', routeName: 'Route C - DHA', vehicle: 'Van - LEA 9012', stops: 6, fare: 3000, driver: 'Kamran', phone: '0300-5550103' },
      { id: 'tr4', routeName: 'Route D - Cantt', vehicle: 'Bus - LEA 3456', stops: 10, fare: 2800, driver: 'Aslam', phone: '0300-5550104' }
    ];
    var hostel = [
      { id: 'h1', roomNo: 'H-101', capacity: 4, occupied: 3, type: 'Boys', warden: 'Mr. Iqbal' },
      { id: 'h2', roomNo: 'H-102', capacity: 4, occupied: 4, type: 'Boys', warden: 'Mr. Iqbal' },
      { id: 'h3', roomNo: 'G-201', capacity: 3, occupied: 2, type: 'Girls', warden: 'Mrs. Salma' },
      { id: 'h4', roomNo: 'G-202', capacity: 3, occupied: 1, type: 'Girls', warden: 'Mrs. Salma' }
    ];
    var certificates = [
      { id: 'ct1', studentId: 'st2', type: 'Character Certificate', issueDate: iso(addDays(today, -20)), status: 'Issued' },
      { id: 'ct2', studentId: 'st5', type: 'Leaving Certificate', issueDate: iso(addDays(today, -10)), status: 'Issued' },
      { id: 'ct3', studentId: 'st9', type: 'Bonafide Certificate', issueDate: d0, status: 'Pending' }
    ];
    var events = [
      { id: 'ev1', title: 'Annual Sports Day', date: iso(addDays(today, 12)), audience: 'All', details: 'At the main ground, 9:00 AM.' },
      { id: 'ev2', title: 'Parent-Teacher Meeting', date: iso(addDays(today, 5)), audience: 'Parents', details: 'Discuss mid-term results.' },
      { id: 'ev3', title: 'Winter Holidays', date: iso(addDays(today, 40)), audience: 'All', details: 'School reopens in January.' },
      { id: 'ev4', title: 'Science Exhibition', date: iso(addDays(today, -15)), audience: 'Students', details: 'Projects displayed in the lab.' }
    ];
    var expenses = [
      { id: 'ex1', title: 'Electricity bill', category: 'Utilities', amount: 42000, date: iso(addDays(today, -8)), status: 'Active', reason: '' },
      { id: 'ex2', title: 'Lab equipment', category: 'Academic', amount: 65000, date: iso(addDays(today, -15)), status: 'Active', reason: '' },
      { id: 'ex3', title: 'Van maintenance', category: 'Transport', amount: 18000, date: iso(addDays(today, -3)), status: 'Active', reason: '' },
      { id: 'ex4', title: 'Stationery', category: 'Admin', amount: 7500, date: iso(addDays(today, -1)), status: 'Active', reason: '' }
    ];
    var payroll = teachers.map(function (t, i) {
      return { id: 'pr' + (i + 1), teacherId: t.id, month: month, basic: t.salary, allowances: 5000, deduction: 0, date: iso(addDays(today, -2)), status: 'Active', reason: '' };
    });
    var users = [
      { id: 'u1', name: 'Admin User', email: 'admin@campora.demo', password: 'admin123', role: 'Administrator', status: 'Active' },
      { id: 'u2', name: 'Helen Carter', email: 'teacher@campora.demo', password: 'teacher123', role: 'Teacher', status: 'Active' },
      { id: 'u3', name: 'Ayesha Adams', email: 'student@campora.demo', password: 'student123', role: 'Student', status: 'Active' },
      { id: 'u4', name: 'Tariq Mehmood', email: 'parent@campora.demo', password: 'parent123', role: 'Parent', status: 'Active' }
    ];
    var branches = [
      { id: 'b1', name: 'Main Campus', address: '12 Learning Way, Lahore', phone: '042-1110101', head: 'Admin User' },
      { id: 'b2', name: 'City Branch', address: '5 College Road, Lahore', phone: '042-1110102', head: 'Helen Carter' }
    ];
    var settings = [
      { id: 'set1', key: 'School name', value: 'Campora Demo High School' },
      { id: 'set2', key: 'Academic year', value: '2025/2026' },
      { id: 'set3', key: 'Currency', value: 'PKR' },
      { id: 'set4', key: 'Late fee (PKR)', value: '500' }
    ];
    var notifications = [
      { id: 'nt1', title: 'Fee deadline', body: 'Monthly challans are due on the 10th.', audience: 'Parents', date: iso(addDays(today, -1)) },
      { id: 'nt2', title: 'Result cards ready', body: 'Mid-term result cards can be collected from the office.', audience: 'Students', date: iso(addDays(today, -3)) }
    ];
    var messages = [
      { id: 'ms1', name: 'Sana Khalid', email: 'sana@example.com', subject: 'Admission query', body: 'Are seats available in Grade 7 for the next term?', date: iso(addDays(today, -2)), status: 'New' },
      { id: 'ms2', name: 'Bilal Ahmed', email: 'bilal@example.com', subject: 'Transport route', body: 'Does Route C cover the DHA Phase 2 stop?', date: d0, status: 'New' }
    ];
    var tenants = [
      { id: 'tn1', name: 'Campora Demo High School', plan: 'Pro', domain: 'main.campora.demo', status: 'Active' },
      { id: 'tn2', name: 'City Branch School', plan: 'Basic', domain: 'city.campora.demo', status: 'Trial' }
    ];
    var plans = [
      { id: 'pl1', name: 'Basic', price: 6000, period: 'month', maxStudents: 500, features: 'Students, attendance, fees' },
      { id: 'pl2', name: 'Pro', price: 12000, period: 'month', maxStudents: 2000, features: 'Everything in Basic plus exams, payroll, library' }
    ];
    var subscriptions = [
      { id: 'sb1', tenantId: 'tn1', planId: 'pl2', startDate: iso(addDays(today, -60)), status: 'Active', reason: '' },
      { id: 'sb2', tenantId: 'tn2', planId: 'pl1', startDate: iso(addDays(today, -10)), status: 'Active', reason: '' }
    ];
    var subPayments = [
      { id: 'sp1', subscriptionId: 'sb1', amount: 12000, date: iso(addDays(today, -30)), method: 'Bank Transfer', status: 'Active', reason: '' },
      { id: 'sp2', subscriptionId: 'sb1', amount: 12000, date: d0, method: 'Bank Transfer', status: 'Active', reason: '' },
      { id: 'sp3', subscriptionId: 'sb2', amount: 6000, date: iso(addDays(today, -5)), method: 'Cash', status: 'Active', reason: '' }
    ];
    var timetable = [];
    var tdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], tperiods = ['08:30', '09:30', '10:45', '11:45', '13:00'];
    classes.forEach(function (c, ci) {
      tdays.forEach(function (day, di) {
        tperiods.forEach(function (per, pi) {
          timetable.push({ id: uid('tt'), classId: c.id, day: day, period: per, subjectId: subjects[(ci + di + pi) % subjects.length].id, teacherId: c.teacherId });
        });
      });
    });

    return {
      version: 2,
      students: students, parents: parents, admissions: admissions, classes: classes, subjects: subjects,
      teachers: teachers, timetable: timetable, studentAttendance: studentAttendance, staffAttendance: staffAttendance,
      homework: homework, exams: exams, marks: marks, feeStructures: feeStructures, feeChallans: feeChallans,
      feePayments: feePayments, scholarships: scholarships, library: library, transport: transport, hostel: hostel,
      certificates: certificates, events: events, expenses: expenses, payroll: payroll, users: users,
      branches: branches, settings: settings, notifications: notifications, messages: messages,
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
      if (!parsed || !Array.isArray(parsed.students)) throw new Error('shape');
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
    audit('Create', m, rec.name || rec.title || rec.studentName || rec.key || rec.id);
    save();
    return rec;
  }
  function update(m, id, patch) {
    var r = get(m, id);
    if (!r) return null;
    Object.keys(patch).forEach(function (k) { r[k] = patch[k]; });
    audit('Update', m, r.name || r.title || r.studentName || r.key || id);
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
    r.status = verb || 'Cancelled';
    r.reason = reason;
    audit(verb || 'Cancel', m, id + ' - ' + reason);
    save();
    return true;
  }

  // ---- Correct math helpers ----
  function pkr(n) { return 'PKR ' + Math.round(n).toLocaleString('en-PK'); }
  function challanTotal(c) { return (+c.tuition || 0) + (+c.transport || 0) + (+c.other || 0); }
  function challanPaid(challanId) {
    return list('feePayments').filter(function (p) { return p.challanId === challanId && p.status === 'Active'; })
      .reduce(function (s, p) { return s + (+p.amount || 0); }, 0);
  }
  function studentDiscount(studentId) {
    return list('scholarships').filter(function (s) { return s.studentId === studentId; })
      .reduce(function (s, r) { return s + (+r.amount || 0); }, 0);
  }
  function feeSummary() {
    var billed = 0, paid = 0, discounts = 0;
    list('feeChallans').forEach(function (c) {
      if (c.status === 'Active') { billed += challanTotal(c); paid += Math.min(challanPaid(c.id), challanTotal(c)); }
    });
    list('scholarships').forEach(function (s) { discounts += (+s.amount || 0); });
    var outstanding = Math.max(0, billed - paid);
    return { billed: billed, paid: paid, discounts: discounts, outstanding: outstanding };
  }
  function attendancePercent(studentId) {
    var rows = list('studentAttendance').filter(function (a) { return a.studentId === studentId; });
    if (!rows.length) return null;
    var ok = rows.filter(function (a) { return a.status === 'Present' || a.status === 'Late'; }).length;
    return Math.round(100 * ok / rows.length);
  }
  function markPercent(mk) { return mk.max ? Math.round(100 * mk.marks / mk.max) : 0; }
  function grade(p) { return p >= 80 ? 'A' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F'; }
  function studentResult(studentId, examId) {
    var rows = list('marks').filter(function (m) { return m.studentId === studentId && (!examId || m.examId === examId); });
    var obtained = rows.reduce(function (s, m) { return s + (+m.marks || 0); }, 0);
    var max = rows.reduce(function (s, m) { return s + (+m.max || 0); }, 0);
    var pct = max ? Math.round(100 * obtained / max) : 0;
    return { subjects: rows.length, obtained: obtained, max: max, percent: pct, grade: grade(pct) };
  }

  // ---- Export / import ----
  function exportJSON() { return JSON.stringify(state, null, 2); }
  function importJSON(text) {
    var parsed = JSON.parse(text); // throws on bad JSON, caller shows the error
    if (!parsed || !Array.isArray(parsed.students)) throw new Error('Not a Campora backup file.');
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

  global.CamporaData = {
    list: list, get: get, create: create, update: update, remove: remove, cancel: cancel,
    audit: audit, seed: seed, resetDemo: resetDemo, wasRestored: function () { return restored; },
    exportJSON: exportJSON, importJSON: importJSON,
    getSession: getSession, setSession: setSession, clearSession: clearSession,
    PROTECTED: PROTECTED, READONLY: READONLY, uid: uid,
    pkr: pkr, challanTotal: challanTotal, challanPaid: challanPaid, studentDiscount: studentDiscount,
    feeSummary: feeSummary, attendancePercent: attendancePercent, markPercent: markPercent, grade: grade,
    studentResult: studentResult,
    className: function (id) { var c = get('classes', id); return c ? c.name : '—'; },
    subjectName: function (id) { var s = get('subjects', id); return s ? s.name : '—'; },
    teacherName: function (id) { var t = get('teachers', id); return t ? t.name : '—'; },
    studentName: function (id) { var s = get('students', id); return s ? s.firstName + ' ' + s.lastName : '—'; },
    planName: function (id) { var p = get('plans', id); return p ? p.name : '—'; },
    tenantName: function (id) { var t = get('tenants', id); return t ? t.name : '—'; }
  };
})(window);