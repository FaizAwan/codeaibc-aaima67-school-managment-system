// Compatibility shim: older screens use CamporaStore; everything now lives in data.js.
(function (global) {
  'use strict';
  var D = global.CamporaData;
  global.CamporaStore = {
    getAll: D.list,
    findById: D.get,
    upsert: function (collection, record) {
      return D.get(collection, record.id) ? D.update(collection, record.id, record) : D.create(collection, record);
    },
    remove: function (collection, id) { D.remove(collection, id); },
    resetDemo: function () { D.resetDemo(); D.clearSession(); },
    wasRestored: D.wasRestored,
    getSession: D.getSession, setSession: D.setSession, clearSession: D.clearSession,
    getSchool: function () { return { name: 'Campora Demo High School', academicYear: '2025/2026' }; },
    className: D.className, subjectName: D.subjectName, uid: D.uid
  };
})(window);