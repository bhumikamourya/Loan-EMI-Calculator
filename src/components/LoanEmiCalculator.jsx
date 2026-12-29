import { useEffect, useId, useMemo, useState } from 'react';
import {
  DEFAULT_LIMITS,
  calculateEmi,
  formatCurrency,
  getCurrencySymbol,
  validateEmiInputs,
} from './emiMath';
import './LoanEmiCalculator.css';

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}


//   Reusable Loan EMI Calculator component.
 
//   Props:
//   - defaultAmount: initial principal (default 500000)
//   - defaultRate: initial annual interest rate % (default 9.5)
//   - defaultTenure: initial tenure value (default 5)
//   - defaultTenureUnit: 'years' | 'months' (default 'years')
//   - currency: ISO 4217 currency code (default 'INR')
//   - locale: BCP 47 locale tag (default 'en-IN')
//   - limits: override min/max bounds from DEFAULT_LIMITS
//   - title: heading text
//   - subtitle: helper text beneath the heading
//   - onCalculate: optional callback invoked whenever valid outputs update

export function LoanEmiCalculator({
  defaultAmount = 500000,
  defaultRate = 9.5,
  defaultTenure = 5,
  defaultTenureUnit = 'years',
  currency = 'INR',
  locale = 'en-IN',
  limits,
  title = 'Loan EMI Calculator',
  subtitle = 'Estimate your monthly installment and total interest payable.',
  titleTag = 'h2',
  onCalculate,
}) {
  const TitleTag = titleTag;
  const amountId = useId();
  const rateId = useId();
  const tenureId = useId();
  const amountErrorId = useId();
  const rateErrorId = useId();
  const tenureErrorId = useId();

  const mergedLimits = useMemo(
    () => ({
      amount: { ...DEFAULT_LIMITS.amount, ...limits?.amount },
      rate: { ...DEFAULT_LIMITS.rate, ...limits?.rate },
      tenureYears: { ...DEFAULT_LIMITS.tenureYears, ...limits?.tenureYears },
      tenureMonths: { ...DEFAULT_LIMITS.tenureMonths, ...limits?.tenureMonths },
    }),
    [limits]
  );

  const [amount, setAmount] = useState(String(defaultAmount));
  const [rate, setRate] = useState(String(defaultRate));
  const [tenure, setTenure] = useState(String(defaultTenure));
  const [tenureUnit, setTenureUnit] = useState(
    defaultTenureUnit === 'months' ? 'months' : 'years'
  );

  const currencySymbol = useMemo(
    () => getCurrencySymbol(locale, currency),
    [locale, currency]
  );

  const validation = useMemo(
    () =>
      validateEmiInputs(
        { amount, rate, tenure, tenureUnit },
        { limits: mergedLimits, locale, currency }
      ),
    [amount, rate, tenure, tenureUnit, mergedLimits, locale, currency]
  );

  const result = useMemo(
    () => (validation.isValid ? calculateEmi(validation.values) : null),
    [validation]
  );

  useEffect(() => {
    if (typeof onCalculate === 'function') {
      onCalculate(result);
    }
  }, [result, onCalculate]);

  const isDirty =
    amount !== String(defaultAmount) ||
    rate !== String(defaultRate) ||
    tenure !== String(defaultTenure) ||
    tenureUnit !== (defaultTenureUnit === 'months' ? 'months' : 'years');

  const formatMoney = (value) => formatCurrency(value, { locale, currency });

  const handleTenureUnitChange = (nextUnit) => {
    if (nextUnit === tenureUnit) return;
    const numeric = Number(String(tenure).trim().replaceAll(',', ''));
    if (Number.isFinite(numeric) && numeric > 0) {
      if (nextUnit === 'months') {
        setTenure(String(Math.round(numeric * 12)));
      } else {
        const years = Number((numeric / 12).toFixed(2));
        setTenure(String(years));
      }
    }
    setTenureUnit(nextUnit);
  };

  const handleReset = () => {
    setAmount(String(defaultAmount));
    setRate(String(defaultRate));
    setTenure(String(defaultTenure));
    setTenureUnit(defaultTenureUnit === 'months' ? 'months' : 'years');
  };

  // Slider display bounds stay practical while direct text input accepts up to limits.max
  const amountSliderMin = Math.max(mergedLimits.amount.min, 10000);
  const amountSliderMax = Math.min(mergedLimits.amount.max, 10000000);
  const amountSliderStep = amountSliderMax >= 1000000 ? 10000 : 1000;
  const amountNumeric = Number(String(amount).replaceAll(',', ''));
  const amountSliderValue = Number.isFinite(amountNumeric)
    ? clamp(amountNumeric, amountSliderMin, amountSliderMax)
    : amountSliderMin;

  const rateSliderMin = mergedLimits.rate.min;
  const rateSliderMax = Math.min(mergedLimits.rate.max, 30);
  const rateNumeric = Number(String(rate).replaceAll(',', ''));
  const rateSliderValue = Number.isFinite(rateNumeric)
    ? clamp(rateNumeric, rateSliderMin, rateSliderMax)
    : rateSliderMin;

  const tenureSliderMin =
    tenureUnit === 'months'
      ? mergedLimits.tenureMonths.min
      : mergedLimits.tenureYears.min;
  const tenureSliderMax =
    tenureUnit === 'months'
      ? Math.min(mergedLimits.tenureMonths.max, 360)
      : Math.min(mergedLimits.tenureYears.max, 30);
  const tenureNumeric = Number(String(tenure).replaceAll(',', ''));
  const tenureSliderValue = Number.isFinite(tenureNumeric)
    ? clamp(tenureNumeric, tenureSliderMin, tenureSliderMax)
    : tenureSliderMin;

  const sliderProgress = (value, min, max) => {
    if (max <= min) return '0%';
    return `${(((value - min) / (max - min)) * 100).toFixed(2)}%`;
  };

  const tenureSummary = result
    ? result.totalMonths === 1
      ? '1 month'
      : `${result.totalMonths} months`
    : '—';

  return (
    <section className="emi-calc" aria-label={title}>
      <header className="emi-calc__header">
        <div className="emi-calc__heading-group">
          <TitleTag className="emi-calc__title">{title}</TitleTag>
          {subtitle && <p className="emi-calc__subtitle">{subtitle}</p>}
        </div>
        <button
          type="button"
          className="emi-calc__reset"
          onClick={handleReset}
          disabled={!isDirty}
          aria-label="Reset calculator to default values"
        >
          Reset
        </button>
      </header>

      <div className="emi-calc__body">
        <form
          className="emi-calc__inputs"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          {/* Loan Amount */}
          <div className="emi-field">
            <div className="emi-field__label-row">
              <label htmlFor={amountId} className="emi-field__label">
                Loan Amount
              </label>
              <span className="emi-field__hint">
                {formatMoney(mergedLimits.amount.min)} –{' '}
                {formatMoney(mergedLimits.amount.max)}
              </span>
            </div>
            <div
              className={`emi-input-wrap${validation.errors.amount ? ' is-invalid' : ''}`}
            >
              <span className="emi-input-wrap__affix" aria-hidden="true">
                {currencySymbol}
              </span>
              <input
                id={amountId}
                name="amount"
                type="text"
                inputMode="decimal"
                className="emi-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={Boolean(validation.errors.amount)}
                aria-describedby={
                  validation.errors.amount ? amountErrorId : undefined
                }
                placeholder="500000"
              />
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Loan amount slider"
              min={amountSliderMin}
              max={amountSliderMax}
              step={amountSliderStep}
              value={amountSliderValue}
              onChange={(e) => setAmount(e.target.value)}
              style={{
                '--slider-progress': sliderProgress(
                  amountSliderValue,
                  amountSliderMin,
                  amountSliderMax
                ),
              }}
            />
            {validation.errors.amount && (
              <p id={amountErrorId} className="emi-field__error" role="alert">
                {validation.errors.amount}
              </p>
            )}
          </div>

          {/* Interest Rate */}
          <div className="emi-field">
            <div className="emi-field__label-row">
              <label htmlFor={rateId} className="emi-field__label">
                Interest Rate (p.a.)
              </label>
              <span className="emi-field__hint">
                {mergedLimits.rate.min}% – {mergedLimits.rate.max}%
              </span>
            </div>
            <div
              className={`emi-input-wrap${validation.errors.rate ? ' is-invalid' : ''}`}
            >
              <input
                id={rateId}
                name="rate"
                type="text"
                inputMode="decimal"
                className="emi-input"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                aria-invalid={Boolean(validation.errors.rate)}
                aria-describedby={
                  validation.errors.rate ? rateErrorId : undefined
                }
                placeholder="9.5"
              />
              <span
                className="emi-input-wrap__affix emi-input-wrap__affix--right"
                aria-hidden="true"
              >
                %
              </span>
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Interest rate slider"
              min={rateSliderMin}
              max={rateSliderMax}
              step={0.1}
              value={rateSliderValue}
              onChange={(e) => setRate(e.target.value)}
              style={{
                '--slider-progress': sliderProgress(
                  rateSliderValue,
                  rateSliderMin,
                  rateSliderMax
                ),
              }}
            />
            {validation.errors.rate && (
              <p id={rateErrorId} className="emi-field__error" role="alert">
                {validation.errors.rate}
              </p>
            )}
          </div>

          {/* Loan Tenure */}
          <div className="emi-field">
            <div className="emi-field__label-row">
              <label htmlFor={tenureId} className="emi-field__label">
                Loan Tenure
              </label>
              <div
                className="emi-unit-toggle"
                role="group"
                aria-label="Tenure unit"
              >
                <button
                  type="button"
                  className={`emi-unit-toggle__btn${tenureUnit === 'years' ? ' is-active' : ''}`}
                  onClick={() => handleTenureUnitChange('years')}
                  aria-pressed={tenureUnit === 'years'}
                >
                  Yr
                </button>
                <button
                  type="button"
                  className={`emi-unit-toggle__btn${tenureUnit === 'months' ? ' is-active' : ''}`}
                  onClick={() => handleTenureUnitChange('months')}
                  aria-pressed={tenureUnit === 'months'}
                >
                  Mo
                </button>
              </div>
            </div>
            <div
              className={`emi-input-wrap${validation.errors.tenure ? ' is-invalid' : ''}`}
            >
              <input
                id={tenureId}
                name="tenure"
                type="text"
                inputMode="decimal"
                className="emi-input"
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                aria-invalid={Boolean(validation.errors.tenure)}
                aria-describedby={
                  validation.errors.tenure ? tenureErrorId : undefined
                }
                placeholder={tenureUnit === 'months' ? '60' : '5'}
              />
              <span
                className="emi-input-wrap__affix emi-input-wrap__affix--right"
                aria-hidden="true"
              >
                {tenureUnit === 'months' ? 'months' : 'years'}
              </span>
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Loan tenure slider"
              min={tenureSliderMin}
              max={tenureSliderMax}
              step={1}
              value={tenureSliderValue}
              onChange={(e) => setTenure(e.target.value)}
              style={{
                '--slider-progress': sliderProgress(
                  tenureSliderValue,
                  tenureSliderMin,
                  tenureSliderMax
                ),
              }}
            />
            {validation.errors.tenure && (
              <p id={tenureErrorId} className="emi-field__error" role="alert">
                {validation.errors.tenure}
              </p>
            )}
          </div>
        </form>

        {/* Results */}
        <output className="emi-calc__results" aria-live="polite">
          <div className="emi-hero">
            <span className="emi-hero__label">Monthly EMI</span>
            <strong className="emi-hero__value">
              {result ? formatMoney(result.emi) : '—'}
            </strong>
            <span className="emi-hero__meta">
              {result
                ? `for ${tenureSummary} at ${result.annualRate}% p.a.`
                : 'Fix highlighted inputs to calculate EMI.'}
            </span>
          </div>

          <div className="emi-breakdown">
            <div className="emi-breakdown__row">
              <span className="emi-breakdown__label">
                <span className="emi-dot emi-dot--principal" aria-hidden="true" />
                Principal Amount
              </span>
              <span className="emi-breakdown__value">
                {result ? formatMoney(result.principal) : '—'}
              </span>
            </div>

            <div className="emi-breakdown__row">
              <span className="emi-breakdown__label">
                <span className="emi-dot emi-dot--interest" aria-hidden="true" />
                Total Interest
              </span>
              <span className="emi-breakdown__value emi-breakdown__value--interest">
                {result ? formatMoney(result.totalInterest) : '—'}
              </span>
            </div>

            <div className="emi-breakdown__row emi-breakdown__row--total">
              <span className="emi-breakdown__label">Total Payable</span>
              <span className="emi-breakdown__value">
                {result ? formatMoney(result.totalPayment) : '—'}
              </span>
            </div>
          </div>

          <div className="emi-split">
            <div
              className="emi-split__bar"
              role="img"
              aria-label={
                result
                  ? `Principal ${result.principalPercent.toFixed(1)} percent, Interest ${result.interestPercent.toFixed(1)} percent`
                  : 'Repayment breakdown unavailable'
              }
            >
              <div
                className="emi-split__segment emi-split__segment--principal"
                style={{
                  width: result ? `${result.principalPercent}%` : '0%',
                }}
              />
              <div
                className="emi-split__segment emi-split__segment--interest"
                style={{
                  width: result ? `${result.interestPercent}%` : '0%',
                }}
              />
            </div>
            <div className="emi-split__legend">
              <span>
                Principal{' '}
                <strong>
                  {result ? `${result.principalPercent.toFixed(1)}%` : '—'}
                </strong>
              </span>
              <span>
                Interest{' '}
                <strong>
                  {result ? `${result.interestPercent.toFixed(1)}%` : '—'}
                </strong>
              </span>
            </div>
          </div>
        </output>
      </div>
    </section>
  );
}

export default LoanEmiCalculator;
