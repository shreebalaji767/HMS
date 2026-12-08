/* HMS in-browser REST-style Mock API.
 * Development adapter only: no network listener, backend, auth, or shared database.
 * Persistent records remain in the app's encrypted LocalStorage envelope.
 */
(function (root) {
  'use strict';

  const MODULES = [
    'patients', 'appointments', 'visits', 'admissions', 'staff',
    'prescriptions', 'lab', 'radiology', 'pharmacy', 'billing',
    'inventory', 'insurance', 'vitals', 'discharges', 'expenses',
    'cashClosings', 'suppliers', 'purchases', 'nursing', 'emergency', 'ot', 'maternity', 'vaccinations', 'birthDeath', 'housekeeping', 'maintenance', 'ambulance', 'diet', 'attendance', 'equipment', 'users', 'reminders', 'certificates', 'auditLogs'
  ];
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
  const database = Object.fromEntries(MODULES.map(name => [name, []]));
  const now = () => new Date().toISOString();

  function response(status, data, message) {
    return { ok: status >= 200 && status < 300, status, data: clone(data), message: message || null };
  }
  function validateDataset(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Request body must contain a dataset object.');
    for (const module of MODULES) {
      if (!Array.isArray(data[module])) throw new Error('Invalid or missing module: ' + module);
      const ids = new Set();
      for (const record of data[module]) {
        if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid record in ' + module);
        if (record.id != null) {
          const id = String(record.id);
          if (ids.has(id)) throw new Error('Duplicate record ID in ' + module);
          ids.add(id);
        }
      }
    }
    return data;
  }
  function seed(data) {
    validateDataset(data);
    for (const module of MODULES) database[module] = clone(data[module]);
    return clone(database);
  }
  async function request(method, path, body) {
    method = String(method || 'GET').toUpperCase();
    const url = new URL(path, 'https://hms.mock.local');
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'api') return response(404, null, 'Route not found');
    if (parts.length === 2 && parts[1] === 'health' && method === 'GET') {
      return response(200, { status: 'ok', mode: 'in-browser-mock', modules: MODULES.length, records: MODULES.reduce((n, key) => n + database[key].length, 0), timestamp: now() });
    }
    if (parts.length === 2 && parts[1] === 'data') {
      if (method === 'GET') return response(200, database);
      if (method === 'PUT') {
        try { return response(200, seed(body && body.data), 'Dataset replaced'); }
        catch (error) { return response(400, null, error.message); }
      }
    }
    if (parts.length >= 2 && MODULES.includes(parts[1])) {
      const module = parts[1], id = parts[2];
      if (!id && method === 'GET') return response(200, database[module]);
      if (!id && method === 'POST') {
        if (!body || typeof body !== 'object' || Array.isArray(body)) return response(400, null, 'A record object is required');
        if (body.id && database[module].some(row => String(row.id) === String(body.id))) return response(409, null, 'Record ID already exists');
        const record = { ...clone(body), id: body.id || 'MOCK-' + Math.random().toString(36).slice(2, 10).toUpperCase(), createdAt: body.createdAt || now() };
        database[module].unshift(record);
        return response(201, record, 'Record created');
      }
      if (id && method === 'GET') {
        const record = database[module].find(row => String(row.id) === decodeURIComponent(id));
        return record ? response(200, record) : response(404, null, 'Record not found');
      }
      if (id && method === 'PUT') {
        const index = database[module].findIndex(row => String(row.id) === decodeURIComponent(id));
        if (index < 0) return response(404, null, 'Record not found');
        if (!body || typeof body !== 'object' || Array.isArray(body)) return response(400, null, 'A record object is required');
        database[module][index] = { ...database[module][index], ...clone(body), id: database[module][index].id, updatedAt: now() };
        return response(200, database[module][index], 'Record updated');
      }
      if (id && method === 'DELETE') {
        const index = database[module].findIndex(row => String(row.id) === decodeURIComponent(id));
        if (index < 0) return response(404, null, 'Record not found');
        const removed = database[module].splice(index, 1)[0];
        return response(200, removed, 'Record deleted');
      }
    }
    return response(405, null, 'Method or route not supported');
  }

  root.HMSMockAPI = Object.freeze({
    request,
    modules: () => MODULES.slice(),
    status: () => ({ label: 'Active · in-browser', resources: MODULES.length, persistent: false, networkServer: false })
  });
})(window);
