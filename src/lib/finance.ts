/** Standard reducing-balance EMI. rate = annual % ; months = tenure in months */
export function emi(principal: number, annualRate: number, months: number) {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRate / 12 / 100;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

/** Largest principal whose EMI fits a monthly budget */
export function principalFor(monthly: number, annualRate: number, months: number) {
  if (monthly <= 0 || months <= 0) return 0;
  const r = annualRate / 12 / 100;
  if (r === 0) return monthly * months;
  const f = Math.pow(1 + r, months);
  return (monthly * (f - 1)) / (r * f);
}

export const inr = (n: number) =>
  '₹' + Math.round(n).toLocaleString('en-IN');

export const inrShort = (n: number) => {
  if (n >= 1e7) return '₹' + (n / 1e7).toFixed(n % 1e7 === 0 ? 0 : 2) + ' Cr';
  if (n >= 1e5) return '₹' + (n / 1e5).toFixed(n % 1e5 === 0 ? 0 : 1) + ' L';
  return inr(n);
};

/** digits only, used for number inputs typed with commas */
export const num = (s: string) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
