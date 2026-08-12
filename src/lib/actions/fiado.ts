"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

async function findOwnedInstallment(userId: string, installmentId: string) {
  return prisma.fiadoInstallment.findFirst({
    where: { id: installmentId, fiadoDebt: { sale: { userId } } },
  });
}

export async function markInstallmentPaidAction(installmentId: string) {
  const user = await requireUser();

  const installment = await findOwnedInstallment(user.id, installmentId);
  if (!installment) return { error: "Parcela não encontrada." };

  // Marca como pago o que ainda falta (cobre o caso de já existir pagamento parcial).
  await prisma.fiadoInstallment.update({
    where: { id: installmentId },
    data: { status: "PAGO", paidAt: new Date(), paidAmount: installment.amount },
  });

  revalidatePath("/fiado");
  revalidatePath("/dashboard");
  return {};
}

export async function markInstallmentPendingAction(installmentId: string) {
  const user = await requireUser();

  const installment = await findOwnedInstallment(user.id, installmentId);
  if (!installment) return { error: "Parcela não encontrada." };

  await prisma.fiadoInstallment.update({
    where: { id: installmentId },
    data: { status: "PENDENTE", paidAt: null, paidAmount: null },
  });

  revalidatePath("/fiado");
  revalidatePath("/dashboard");
  return {};
}

const partialPaymentSchema = z.object({
  amount: z.coerce.number().positive("Informe um valor maior que zero"),
  paidAt: z.string().optional(),
});

export type PartialPaymentResult = { error?: string } | undefined;

// Registra um pagamento parcial numa data qualquer (não precisa seguir o vencimento
// original nem uma periodicidade fixa) e acumula sobre o que já foi pago daquela parcela.
export async function registerPartialPaymentAction(
  installmentId: string,
  _prev: PartialPaymentResult,
  formData: FormData
): Promise<PartialPaymentResult> {
  const user = await requireUser();

  const parsed = partialPaymentSchema.safeParse({
    amount: formData.get("amount"),
    paidAt: formData.get("paidAt") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const installment = await findOwnedInstallment(user.id, installmentId);
  if (!installment) return { error: "Parcela não encontrada." };

  const alreadyPaid = installment.paidAmount ?? 0;
  const remaining = Math.round((installment.amount - alreadyPaid) * 100) / 100;

  if (parsed.data.amount > remaining + 0.009) {
    return { error: `Valor maior que o restante desta parcela (${remaining.toFixed(2)}).` };
  }

  const newPaidAmount = Math.round((alreadyPaid + parsed.data.amount) * 100) / 100;
  const fullyPaid = newPaidAmount >= installment.amount - 0.009;
  const paidAt = parsed.data.paidAt ? new Date(`${parsed.data.paidAt}T12:00:00`) : new Date();

  await prisma.fiadoInstallment.update({
    where: { id: installmentId },
    data: {
      paidAmount: newPaidAmount,
      status: fullyPaid ? "PAGO" : "PARCIAL",
      paidAt,
    },
  });

  revalidatePath("/fiado");
  revalidatePath("/dashboard");
  return {};
}
