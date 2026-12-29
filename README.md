# Loan EMI Calculator

A small, reusable React component for calculating monthly loan EMIs, total interest, and total payable amount with live input validation.

## Features

- Inputs with synced sliders for **loan amount**, **interest rate (% p.a.)**, and **tenure**
- **Years / Months** toggle with automatic value conversion
- Inline validation for empty, non-numeric, negative, out-of-range, and fractional-month values
- Handles `0%` interest rate cleanly (avoids division by zero / `NaN`)
- Principal vs. interest breakdown bar and `en-IN` currency formatting (`₹` by default)
- Responsive layout with automatic light/dark mode support

## Folder Structure

```text
loan-emi-calculator/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── LoanEmiCalculator.jsx
│   │   ├── LoanEmiCalculator.css
│   │   ├── emiMath.js
│   │   ├── emiMath.test.js
│   │   └── index.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── eslint.config.js
├── index.html
├── package.json
├── README.md
└── vite.config.js
```

## Formula Used

```text
EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
```

- `P` = Loan principal
- `r` = Monthly interest rate (`annualRate / 12 / 100`)
- `n` = Total number of months

When the interest rate is `0%`, it falls back to `P / n`.

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal (usually `http://localhost:5173`).

## Tests, Lint & Build

```bash
node --test src/components/emiMath.test.js
npm run lint
npm run build
```

## Usage as a Component

Copy `src/components/` into another React project and import it:

```jsx
import { LoanEmiCalculator } from './components';

<LoanEmiCalculator
  defaultAmount={500000}
  defaultRate={9.5}
  defaultTenure={5}
  defaultTenureUnit="years"
  currency="INR"
  locale="en-IN"
  onCalculate={(result) => console.log(result)}
/>
```