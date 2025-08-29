export function invoices(taxProfileId: number) {
  return [
    { taxProfileId, amount: 100 },
    { taxProfileId, amount: 200 },
    { taxProfileId, amount: 300 }
  ];
}