'use strict';

const assert = require('assert');

// Stub sap/ui/model/json/JSONModel and the AJAX-based loadData call, since
// this runs outside a browser. We simulate loadData by synchronously reading
// the same mock JSON files the real app loads at runtime.
const fs = require('fs');
const path = require('path');

global.sap = { ui: {} };

function FakeJSONModel() {
  this._data = {};
}
FakeJSONModel.prototype.loadData = function (sUrl) {
  const file = path.join(__dirname, '../webapp', sUrl);
  this._data = JSON.parse(fs.readFileSync(file, 'utf8'));
};
FakeJSONModel.prototype.getData = function () { return this._data; };
FakeJSONModel.prototype.setProperty = function (sPath, val) {
  const key = sPath.replace(/^\//, '');
  this._data[key] = val;
};
FakeJSONModel.prototype.refresh = function () {};

let factory;
global.sap.ui.define = function (deps, fn) { factory = fn; };
require('../webapp/service/ProcurementService.js');
const ProcurementServiceCtor = factory(FakeJSONModel);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); console.log(`  ✓ ${name}`); passed++; }
  catch (err) { console.log(`  ✗ ${name}\n    ${err.message}`); failed++; }
}

console.log('ProcurementService.js');

test('loads purchase requests from mock data', () => {
  const svc = new ProcurementServiceCtor();
  const requests = svc.getPurchaseRequests();
  assert.ok(requests.length >= 8);
});

test('creates a new purchase request with a generated ID', () => {
  const svc = new ProcurementServiceCtor();
  const before = svc.getPurchaseRequests().length;
  const created = svc.createPurchaseRequest({
    employee: 'Test User', department: 'IT', category: 'Electronics',
    vendorId: 'V001', vendorName: 'Nordic Components AB', amount: 500,
    currency: 'USD', deliveryDate: '2026-08-01', priority: 'Low',
    description: 'Test request'
  });
  assert.ok(created.requestId.startsWith('PR-2026-'));
  assert.strictEqual(svc.getPurchaseRequests().length, before + 1);
});

test('updates purchase request status', () => {
  const svc = new ProcurementServiceCtor();
  const updated = svc.updatePurchaseRequestStatus('PR-2026-0041', 'Approved');
  assert.strictEqual(updated.status, 'Approved');
});

test('retrieves a vendor by ID', () => {
  const svc = new ProcurementServiceCtor();
  const v = svc.getVendorById('V003');
  assert.strictEqual(v.name, 'Rhineland Industrial GmbH');
});

test('computes dashboard stats correctly', () => {
  const svc = new ProcurementServiceCtor();
  const stats = svc.getDashboardStats();
  assert.ok(stats.totalRequests > 0);
  assert.ok(stats.monthlySpend > 0);
  assert.ok(stats.vendorCount > 0);
});

test('aggregates spend by department', () => {
  const svc = new ProcurementServiceCtor();
  const byDept = svc.getSpendByDepartment();
  assert.ok(byDept.length > 0);
  assert.ok(byDept.every(d => d.spend > 0));
});

console.log(`\n${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
