// Dashboard: totals computed live from the data layer, plus the DYNAMIC banner.
(function () {
  'use strict';
  var D = window.CamporaData, U = window.CamporaUI;
  var session = D.getSession();
  if (!session) return;

  document.getElementById('welcome').textContent = 'Welcome back, ' + session.name + '. Here is your school at a glance.';

  var students = D.list('students');
  document.getElementById('stat-students').textContent = students.filter(function (s) { return s.status === 'Active'; }).length;

  var today = new Date().toISOString().slice(0, 10);
  var todays = D.list('studentAttendance').filter(function (a) { return a.date === today; });
  var pct = todays.length ? Math.round(100 * todays.filter(function (a) { return a.status !== 'Absent'; }).length / todays.length) : null;
  document.getElementById('stat-attendance').textContent = pct === null ? 'No data' : pct + '%';

  document.getElementById('stat-fees').textContent = D.pkr(D.feeSummary().outstanding);

  var upcoming = D.list('exams').filter(function (e) { return e.date >= today && e.status === 'Scheduled'; }).length;
  document.getElementById('stat-exams').textContent = upcoming;

  // Attendance chart: last 7 recorded dates
  var dates = Array.from(new Set(D.list('studentAttendance').map(function (a) { return a.date; }))).sort().slice(-7);
  var chart = document.getElementById('attendance-chart');
  chart.innerHTML = dates.map(function (d) {
    var rows = D.list('studentAttendance').filter(function (a) { return a.date === d; });
    var p = rows.length ? Math.round(100 * rows.filter(function (a) { return a.status !== 'Absent'; }).length / rows.length) : 0;
    return '<div class="bar" style="height:' + p + '%" title="' + U.esc(d) + ': ' + p + '%"><span>' + U.esc(d.slice(5)) + '</span></div>';
  }).join('') || '<p class="muted">No attendance recorded yet.</p>';

  var list = document.getElementById('activity-list');
  var items = D.list('audit').slice(0, 6);
  list.innerHTML = items.length ? items.map(function (a) {
    return '<li><span>' + U.esc(a.action + ' - ' + a.module + ': ' + a.detail) + '</span><span class="muted">' + U.esc(new Date(a.time).toLocaleString()) + '</span></li>';
  }).join('') : '<li class="muted">No recent activity.</li>';

  if (D.wasRestored()) U.toast('Stored data was damaged, so the demo data was restored.', 'warning');
})();