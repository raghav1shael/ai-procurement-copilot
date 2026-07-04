'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { loadUI5Module } = require('./ui5-shim');

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ✗ ${name}`);
    console.log(`    ${err.message}`);
    failed++;
  }
}

const AIServiceCtor = loadUI5Module('service/AIService.js', []);
const ai = new AIServiceCtor();

const vendors = JSON.parse(fs.readFileSync(path.join(__dirname, '../webapp/mockdata/vendors.json'))).vendors;
const purchaseRequests = JSON.parse(fs.readFileSync(path.join(__dirname, '../webapp/mockdata/purchaseRequests.json'))).purchaseRequests;
const quotations = JSON.parse(fs.readFileSync(path.join(__dirname, '../webapp/mockdata/quotations.json'))).quotations;
const invoices = JSON.parse(fs.readFileSync(path.join(__dirname, '../webapp/mockdata/invoices.json'))).invoices;

console.log('AIService.js');

// ---- 1. Vendor Recommendation ----
test('recommends the highest-scoring non-blacklisted vendor in a category', () => {
  const result = ai.recommendVendor(vendors, 'Electronics');
  assert.ok(result.recommended);
  assert.notStrictEqual(result.recommended.vendorId, undefined);
  assert.ok(!result.recommended.blacklisted);
  assert.ok(result.explanation.length > 20, 'explanation should be substantive');
});

test('excludes blacklisted vendors from recommendations', () => {
  const result = ai.recommendVendor(vendors, 'Raw Materials');
  // Redstone Chemicals (V007) is the only Raw Materials vendor and is blacklisted
  assert.strictEqual(result.recommended, null);
});

test('ranks all eligible vendors, highest confidence first', () => {
  const result = ai.recommendVendor(vendors, 'Electronics');
  for (let i = 1; i < result.ranked.length; i++) {
    assert.ok(result.ranked[i - 1].confidence >= result.ranked[i].confidence);
  }
});

// ---- 2. Quotation Summarization ----
test('summarizes quotations and picks a balanced recommendation', () => {
  const qs = quotations.filter(q => q.requestId === 'PR-2026-0043');
  const result = ai.summarizeQuotations(qs);
  assert.ok(result.recommendedQuotationId);
  assert.ok(result.summary.includes('Rhineland') || result.summary.includes('Metro'));
  assert.strictEqual(result.comparison.length, 2);
});

test('handles empty quotation list gracefully', () => {
  const result = ai.summarizeQuotations([]);
  assert.strictEqual(result.recommendedQuotationId, null);
});

// ---- 3. Procurement Chat Assistant ----
test('answers "which vendor has the shortest delivery time"', () => {
  const answer = ai.answerQuery('Which vendor has the shortest delivery time?', { vendors, purchaseRequests, invoices });
  // Redstone has the worst delivery; Everclean (3 days) should win
  assert.ok(answer.includes('Everclean') || answer.includes('days'));
});

test('answers "show high-risk suppliers"', () => {
  const answer = ai.answerQuery('Show high-risk suppliers', { vendors, purchaseRequests, invoices });
  assert.ok(answer.includes('Metro Fasteners') || answer.includes('Redstone'));
});

test('answers "what should I approve first"', () => {
  const answer = ai.answerQuery('What should I approve first?', { vendors, purchaseRequests, invoices });
  assert.ok(answer.includes('PR-2026-'));
});

test('falls back to a helpful message for unrecognized queries', () => {
  const answer = ai.answerQuery('what is the meaning of life', { vendors, purchaseRequests, invoices });
  assert.ok(answer.toLowerCase().includes('i can help'));
});

// ---- 4. Spend Insights ----
test('generates non-empty, data-grounded spend insights', () => {
  const insights = ai.generateSpendInsights(purchaseRequests);
  assert.ok(insights.length > 0);
  assert.ok(insights.some(i => i.includes('$')));
});

// ---- 5. Vendor Risk Score ----
test('computes a HIGH risk score for a blacklisted, poor-performing vendor', () => {
  const redstone = vendors.find(v => v.vendorId === 'V007');
  const result = ai.computeVendorRiskScore(redstone);
  assert.strictEqual(result.riskLevel, 'HIGH');
  assert.ok(result.reasons.some(r => r.includes('blacklist')));
});

test('computes a LOW risk score for a strong vendor', () => {
  const kyoto = vendors.find(v => v.vendorId === 'V008');
  const result = ai.computeVendorRiskScore(kyoto);
  assert.strictEqual(result.riskLevel, 'LOW');
});

// ---- 6. Duplicate Invoice / Fraud Detection ----
test('detects the duplicate invoice pair (Everclean ECL-4471)', () => {
  const results = ai.detectInvoiceIssues(invoices, purchaseRequests, vendors);
  const dupes = results.filter(r => r.issues.some(i => i.type === 'DUPLICATE'));
  assert.strictEqual(dupes.length, 1, 'exactly one invoice should be flagged as the duplicate of the other');
});

test('detects the price mismatch on the Metro Fasteners invoice (rejected PR + amount mismatch)', () => {
  const results = ai.detectInvoiceIssues(invoices, purchaseRequests, vendors);
  const metro = results.find(r => r.invoiceId === 'INV-88006');
  assert.ok(metro.issues.some(i => i.type === 'PRICE_MISMATCH'));
  assert.ok(metro.issues.some(i => i.type === 'REJECTED_PR'));
  assert.strictEqual(metro.riskLevel, 'HIGH');
});

test('detects the blacklisted vendor + missing GST on the Redstone invoice', () => {
  const results = ai.detectInvoiceIssues(invoices, purchaseRequests, vendors);
  const redstoneInv = results.find(r => r.invoiceId === 'INV-88005');
  assert.ok(redstoneInv.issues.some(i => i.type === 'BLACKLISTED_VENDOR'));
  assert.ok(redstoneInv.issues.some(i => i.type === 'MISSING_GST'));
});

test('leaves clean invoices unflagged', () => {
  const results = ai.detectInvoiceIssues(invoices, purchaseRequests, vendors);
  const clean = results.find(r => r.invoiceId === 'INV-88001');
  assert.strictEqual(clean.issues.length, 0);
  assert.strictEqual(clean.riskLevel, 'LOW');
});

console.log(`\n${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
