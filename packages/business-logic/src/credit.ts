export function calculateCreditLimit(monthlyIncome: number, score: number) {
  if (monthlyIncome <= 0 || score < 0 || score > 100) return 0;
  return Math.round(monthlyIncome * (score / 100) * 0.25 * 100) / 100;
}
