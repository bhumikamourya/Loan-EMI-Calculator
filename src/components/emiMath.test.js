import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEmi,
  formatCurrency,
  validateEmiInputs,
} from './emiMath.js';

test('calculates standard reducing-balance EMI accurately', () => {
  // ₹5,00,000 at 9.5% p.a. for 5 years (60 months)
  const result = calculateEmi({
    principal: 500000,
    annualRate: 9.5,
    totalMonths: 60,
  });

  assert.ok(result);
  assert.equal(Math.round(result.emi), 10501);
  assert.equal(Math.round(result.totalPayment), 630056);
  assert.equal(Math.round(result.totalInterest), 130056);
  assert.ok(Math.abs(result.principalPercent + result.interestPercent - 100) < 1e-9);
});

test('handles 0% interest rate without NaN or Infinity', () => {
  const result = calculateEmi({
    principal: 120000,
    annualRate: 0,
    totalMonths: 12,
  });

  assert.ok(result);
  assert.equal(result.emi, 10000);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.totalPayment, 120000);
  assert.equal(result.principalPercent, 100);
  assert.equal(result.interestPercent, 0);
});

test('validates empty, non-numeric, out-of-range, and fractional month inputs', () => {
  const empty = validateEmiInputs({
    amount: '',
    rate: '',
    tenure: '',
    tenureUnit: 'years',
  });
  assert.equal(empty.isValid, false);
  assert.ok(empty.errors.amount);
  assert.ok(empty.errors.rate);
  assert.ok(empty.errors.tenure);

  const nonNumeric = validateEmiInputs({
    amount: 'abc',
    rate: '9..5',
    tenure: '12',
    tenureUnit: 'months',
  });
  assert.equal(nonNumeric.isValid, false);
  assert.ok(nonNumeric.errors.amount);
  assert.ok(nonNumeric.errors.rate);
  assert.equal(nonNumeric.errors.tenure, undefined);

  const outOfRange = validateEmiInputs({
    amount: '500',
    rate: '75',
    tenure: '12.5',
    tenureUnit: 'months',
  });
  assert.equal(outOfRange.isValid, false);
  assert.ok(outOfRange.errors.amount);
  assert.ok(outOfRange.errors.rate);
  assert.ok(outOfRange.errors.tenure);

  const negative = validateEmiInputs({
    amount: '-10000',
    rate: '-2',
    tenure: '-5',
    tenureUnit: 'years',
  });
  assert.equal(negative.isValid, false);
  assert.ok(negative.errors.amount);
  assert.ok(negative.errors.rate);
  assert.ok(negative.errors.tenure);
});

test('accepts comma-grouped valid numbers and converts years to months', () => {
  const valid = validateEmiInputs({
    amount: '10,00,000',
    rate: '8.75',
    tenure: '20',
    tenureUnit: 'years',
  });

  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.values, {
    principal: 1000000,
    annualRate: 8.75,
    totalMonths: 240,
  });
});

test('formats INR currency using Indian digit grouping', () => {
  const formatted = formatCurrency(500000, { locale: 'en-IN', currency: 'INR' });
  assert.match(formatted, /5,00,000/);
});
