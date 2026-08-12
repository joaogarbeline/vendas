import { prisma } from "@/lib/db";

export async function getDashboardData(userId: string, days: number) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const [sales, products, installments] = await Promise.all([
    prisma.sale.findMany({
      where: { userId, createdAt: { gte: since } },
      include: { items: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.product.findMany({ where: { userId, active: true } }),
    prisma.fiadoInstallment.findMany({
      where: { fiadoDebt: { sale: { userId } } },
      include: { fiadoDebt: true },
    }),
  ]);

  const totalRevenue = sales.reduce((s, sale) => s + sale.totalAmount, 0);
  const totalCost = sales.reduce((s, sale) => s + sale.totalCost, 0);
  const profit = totalRevenue - totalCost;
  const stockValue = products.reduce((s, p) => s + p.costPrice * p.stockQty, 0);
  const lowStockCount = products.filter((p) => p.stockQty <= p.minStock).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const remaining = (i: (typeof installments)[number]) => i.amount - (i.paidAmount ?? 0);
  const pendentes = installments.filter((i) => i.status !== "PAGO");
  const totalReceber = pendentes.reduce((s, i) => s + remaining(i), 0);
  const totalAtrasado = pendentes.filter((i) => i.dueDate < today).reduce((s, i) => s + remaining(i), 0);

  // Série diária de faturamento
  const dayBuckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    dayBuckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const sale of sales) {
    const key = sale.createdAt.toISOString().slice(0, 10);
    dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + sale.totalAmount);
  }
  const dailySeries = Array.from(dayBuckets.entries()).map(([date, total]) => ({ date, total }));

  // Faturamento por forma de pagamento
  const paymentBuckets = new Map<string, number>();
  for (const sale of sales) {
    paymentBuckets.set(sale.paymentMethod, (paymentBuckets.get(sale.paymentMethod) ?? 0) + sale.totalAmount);
  }
  const paymentBreakdown = Array.from(paymentBuckets.entries()).map(([method, total]) => ({ method, total }));

  // Top produtos por faturamento
  const productBuckets = new Map<string, { qty: number; revenue: number }>();
  for (const sale of sales) {
    for (const item of sale.items) {
      const entry = productBuckets.get(item.productName) ?? { qty: 0, revenue: 0 };
      entry.qty += item.qty;
      entry.revenue += item.subtotal;
      productBuckets.set(item.productName, entry);
    }
  }
  const topProducts = Array.from(productBuckets.entries())
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    totalRevenue,
    totalCost,
    profit,
    stockValue,
    lowStockCount,
    totalReceber,
    totalAtrasado,
    dailySeries,
    paymentBreakdown,
    topProducts,
    salesCount: sales.length,
  };
}
