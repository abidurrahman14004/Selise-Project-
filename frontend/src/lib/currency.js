const bdtFormatter = new Intl.NumberFormat('en-BD', {
  style: 'currency',
  currency: 'BDT',
  maximumFractionDigits: 2,
});

export function formatBDT(value) {
  return bdtFormatter.format(Number(value || 0));
}
