// Cálculo de parcelas do fiado: juros percentual simples aplicado uma vez sobre o total,
// dividido igualmente entre as parcelas (a última parcela absorve o resto do arredondamento).
export function calculateInstallments(params: {
  totalAmount: number;
  interestPercent: number;
  installmentsCount: number;
  firstDueDate: Date;
  intervalDays: number;
}) {
  const { totalAmount, interestPercent, installmentsCount, firstDueDate, intervalDays } = params;

  const totalWithInterest = Math.round(totalAmount * (1 + interestPercent / 100) * 100) / 100;
  const totalCents = Math.round(totalWithInterest * 100);
  const baseCents = Math.floor(totalCents / installmentsCount);
  const remainderCents = totalCents - baseCents * installmentsCount;

  const installments = Array.from({ length: installmentsCount }, (_, i) => {
    const isLast = i === installmentsCount - 1;
    const amountCents = baseCents + (isLast ? remainderCents : 0);
    const dueDate = new Date(firstDueDate);
    dueDate.setDate(dueDate.getDate() + intervalDays * i);
    return {
      number: i + 1,
      dueDate,
      amount: amountCents / 100,
    };
  });

  return { totalWithInterest, installments };
}
