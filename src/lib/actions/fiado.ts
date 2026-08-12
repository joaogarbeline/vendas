"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function markInstallmentPaidAction(installmentId: string) {
  const user = await requireUser();

  const installment = await prisma.fiadoInstallment.findFirst({
    where: { id: installmentId, fiadoDebt: { sale: { userId: user.id } } },
  });
  if (!installment) return { error: "Parcela não encontrada." };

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

  const installment = await prisma.fiadoInstallment.findFirst({
    where: { id: installmentId, fiadoDebt: { sale: { userId: user.id } } },
  });
  if (!installment) return { error: "Parcela não encontrada." };

  await prisma.fiadoInstallment.update({
    where: { id: installmentId },
    data: { status: "PENDENTE", paidAt: null, paidAmount: null },
  });

  revalidatePath("/fiado");
  revalidatePath("/dashboard");
  return {};
}
