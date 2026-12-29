export const DEFAULT_LIMITS = {
    amount: { min: 1000, max: 100000000, label: 'Loan amount' },
    rate: { min: 0, max: 50, label: 'Interest rate' },
    tenureYears: { min: 1, max: 40, label: 'Loan tenure' },
    tenureMonths: { min: 1, max: 480, label: 'Loan tenure' },
};


export function formatCurrency(
    value,
    { locale = 'en-IN', currency = 'INR', maximumFractionDigits = 0 } = {}
) {
    if (!Number.isFinite(value)) return '—';
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits,
        minimumFractionDigits: 0,
    }).format(value);
}


// Resolves the currency symbol for a given locale and ISO currency code.

export function getCurrencySymbol(locale = 'en-IN', currency = 'INR') {
    try {
        const parts = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency,
            currencyDisplay: 'narrowSymbol',
        }).formatToParts(0);
        return parts.find((part) => part.type === 'currency')?.value ?? currency;
    } catch {
        return currency;
    }
}


// Strips grouping commas/spaces and parses a raw input string safely.

function parseNumericInput(raw) {
    if (typeof raw === 'number') return raw;
    if (typeof raw !== 'string') return NaN;
    const cleaned = raw.trim().replaceAll(',', '').replace(/\s+/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') {
        return NaN;
    }
    if (!/^-?\d*(\.\d+)?$/.test(cleaned)) {
        return NaN;
    }
    return Number(cleaned);
}

// Validates raw user inputs for loan amount, annual interest rate, and tenure.

export function validateEmiInputs(
    { amount, rate, tenure, tenureUnit = 'years' },
    options = {}
) {
    const limits = { ...DEFAULT_LIMITS, ...options.limits };
    const locale = options.locale ?? 'en-IN';
    const currency = options.currency ?? 'INR';
    const fmt = (val) => formatCurrency(val, { locale, currency });

    const errors = {};

    const principal = parseNumericInput(amount);
    if (String(amount ?? '').trim() === '') {
        errors.amount = 'Enter a loan amount.';
    } else if (!Number.isFinite(principal)) {
        errors.amount = 'Enter a valid numeric amount.';
    } else if (principal <= 0) {
        errors.amount = 'Loan amount must be greater than 0.';
    } else if (principal < limits.amount.min) {
        errors.amount = `Minimum loan amount is ${fmt(limits.amount.min)}.`;
    } else if (principal > limits.amount.max) {
        errors.amount = `Maximum loan amount is ${fmt(limits.amount.max)}.`;
    }

    const annualRate = parseNumericInput(rate);
    if (String(rate ?? '').trim() === '') {
        errors.rate = 'Enter an annual interest rate.';
    } else if (!Number.isFinite(annualRate)) {
        errors.rate = 'Enter a valid interest rate.';
    } else if (annualRate < limits.rate.min) {
        errors.rate = `Interest rate cannot be less than ${limits.rate.min}%.`;
    } else if (annualRate > limits.rate.max) {
        errors.rate = `Interest rate cannot exceed ${limits.rate.max}%.`;
    }

    const tenureValue = parseNumericInput(tenure);
    const tenureLimit =
        tenureUnit === 'months' ? limits.tenureMonths : limits.tenureYears;

    if (String(tenure ?? '').trim() === '') {
        errors.tenure = `Enter tenure in ${tenureUnit}.`;
    } else if (!Number.isFinite(tenureValue)) {
        errors.tenure = 'Enter a valid numeric tenure.';
    } else if (tenureValue <= 0) {
        errors.tenure = 'Tenure must be greater than 0.';
    } else if (tenureUnit === 'months' && !Number.isInteger(tenureValue)) {
        errors.tenure = 'Tenure in months must be a whole number.';
    } else if (tenureValue < tenureLimit.min) {
        errors.tenure = `Minimum tenure is ${tenureLimit.min} ${tenureUnit === 'months' ? 'month' : 'year'}${tenureLimit.min === 1 ? '' : 's'}.`;
    } else if (tenureValue > tenureLimit.max) {
        errors.tenure = `Maximum tenure is ${tenureLimit.max} ${tenureUnit}.`;
    } else if (tenureUnit === 'years') {
        const convertedMonths = Math.round(tenureValue * 12);
        if (convertedMonths < 1) {
            errors.tenure = 'Tenure must be at least 1 month.';
        }
    }

    const isValid = Object.keys(errors).length === 0;
    const totalMonths = isValid
        ? tenureUnit === 'months'
            ? tenureValue
            : Math.round(tenureValue * 12)
        : null;

    return {
        isValid,
        errors,
        values: isValid
            ? { principal, annualRate, totalMonths }
            : null,
    };
}


 // Calculates reducing-balance Equated Monthly Installment (EMI).
 // Handles 0% annual interest cleanly without division by 0.

export function calculateEmi({ principal, annualRate, totalMonths }) {
    if (
        !Number.isFinite(principal) ||
        !Number.isFinite(annualRate) ||
        !Number.isFinite(totalMonths) ||
        principal <= 0 ||
        annualRate < 0 ||
        totalMonths < 1
    ) {
        return null;
    }

    const monthlyRate = annualRate / 12 / 100;
    let emi;

    if (monthlyRate === 0) {
        emi = principal / totalMonths;
    } else {
        const growth = Math.pow(1 + monthlyRate, totalMonths);
        emi = (principal * monthlyRate * growth) / (growth - 1);
    }

    const totalPayment = emi * totalMonths;
    const totalInterest = Math.max(0, totalPayment - principal);
    const principalPercent = totalPayment > 0 ? (principal / totalPayment) * 100 : 100;
    const interestPercent = Math.max(0, 100 - principalPercent);

    return {
        emi,
        principal,
        totalInterest,
        totalPayment,
        totalMonths,
        annualRate,
        principalPercent,
        interestPercent,
    };
}
