// Login page: demo auth with role switcher (admin, teacher, student, parent).
// Demo only: sample accounts, no real passwords are collected.
(function () {
  'use strict';
  var D = window.CamporaData, U = window.CamporaUI;
  var form = document.getElementById('login-form');
  var email = document.getElementById('email');
  var password = document.getElementById('password');
  var submitBtn = document.getElementById('submit-btn');
  var status = document.getElementById('form-status');

  var params = new URLSearchParams(location.search);
  if (D.getSession()) { window.location.replace('dashboard.html'); return; }

  if (params.get('demo') === '1') {
    email.value = 'admin@campora.demo';
    password.value = 'admin123';
  }

  function validateEmail() {
    var v = email.value.trim();
    var msg = !v ? 'Email is required.' : (!U.isEmail(v) ? 'Enter a valid email address.' : '');
    U.setFieldError(email, msg);
    return !msg;
  }
  function validatePassword() {
    var msg = !password.value ? 'Password is required.' : (password.value.length < 6 ? 'Password must be at least 6 characters.' : '');
    U.setFieldError(password, msg);
    return !msg;
  }

  email.addEventListener('blur', validateEmail);
  password.addEventListener('blur', validatePassword);

  document.getElementById('pw-toggle').addEventListener('click', function (e) {
    var show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    e.currentTarget.textContent = show ? 'Hide' : 'Show';
    e.currentTarget.setAttribute('aria-pressed', String(show));
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = validateEmail() & validatePassword();
    if (!ok) { status.className = 'form-status is-error'; status.textContent = 'Please correct the highlighted fields.'; return; }
    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');
    status.className = 'form-status';
    status.textContent = '';
    var role = form.querySelector('input[name="role"]:checked').value;
    setTimeout(function () {
      var user = D.list('users').find(function (u) {
        return u.email.toLowerCase() === email.value.trim().toLowerCase() && u.password === password.value;
      });
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
      if (!user) {
        status.className = 'form-status is-error';
        status.textContent = 'Incorrect email or password. Try a demo account below.';
        return;
      }
      D.setSession({ id: user.id, name: user.name, email: user.email, role: role || user.role, at: Date.now() });
      status.className = 'form-status is-success';
      status.textContent = 'Signed in. Redirecting…';
      window.location.href = 'dashboard.html';
    }, 400);
  });

  var demoAccounts = {
    Administrator: ['admin@campora.demo', 'admin123'],
    Teacher: ['teacher@campora.demo', 'teacher123'],
    Student: ['student@campora.demo', 'student123'],
    Parent: ['parent@campora.demo', 'parent123']
  };
  document.getElementById('demo-btn').addEventListener('click', function () {
    var role = form.querySelector('input[name="role"]:checked').value;
    var acc = demoAccounts[role] || demoAccounts.Administrator;
    email.value = acc[0];
    password.value = acc[1];
    U.setFieldError(email, '');
    U.setFieldError(password, '');
    form.requestSubmit();
  });
})();