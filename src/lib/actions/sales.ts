"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { calculateInstallments } from "@/lib/fiado";

const cartItemSchema = z.object({
  productId: z.string().min(1),
  qty: z.coerce.number().int().positive("Quantidade deve ser maior que zero"),
});

const saleSchema = z
  .object({
    paymentMethod: z.enum(["PIX", "DINHEIRO", "CARTAO", "FIADO"]),
    items: z.array(cartItemSchema).min(1, "Adicione ao menos um item"),
    customerName: z.string().trim().optional(),
    customerPhone: z.string().trim().optional(),
    installmentsCount: z.coerce.number().int().min(1).max(36).optional(),
    interestPercent: z.coerce.number().min(0).max(1000).optional(),
    firstDueDate: z.string().optional(),
    intervalDays: z.coerce.number().int().min(1).max(90).optional(),
    notes: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === "FIADO") {
      if (!data.customerName) {
        ctx.addIssue({ code: "custom", message: "Informe o nome do cliente", path: ["customerName"] });
      }
      if (!data.customerPhone) {
        ctx.addIssue({ code: "custom", message: "Informe o telefone do cliente", path: ["customerPhone"] });
      }
      if (!data.installmentsCount) {
        ctx.addIssue({ code: "custom", message: "Informe o número de parcelas", path: ["installmentsCount"] });
      }
      if (!data.firstDueDate) {
        ctx.addIssue({ code: "custom", message: "Informe a data do primeiro vencimento", path: ["firstDueDate"] });
      }
    }
  });

export type SaleActionResult = { error?: string } | undefined;

export async function createSaleAction(
  _prev: SaleActionResult,
  formData: FormData
): Promise<SaleActionResult> {
  const user = await requireUser();

  let itemsRaw: unknown;
  try {
    itemsRaw = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "Carrinho inválido." };
  }

  const parsed = saleSchema.safeParse({
    paymentMethod: formData.get("paymentMethod"),
    items: itemsRaw,
    customerName: formData.get("customerName") || undefined,
    customerPhone: formData.get("customerPhone") || undefined,
    installmentsCount: formData.get("installmentsCount") || undefined,
    interestPercent: formData.get("interestPercent") || undefined,
    firstDueDate: formData.get("firstDueDate") || undefined,
    intervalDays: formData.get("intervalDays") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }
  const data = parsed.data;

  // Nunca confiar em preços vindos do cliente: buscamos os produtos no banco.
  const productIds = data.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, userId: user.id },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  for (const item of data.items) {
    const product = productMap.get(item.productId);
    if (!product) return { error: "Produto não encontrado no seu catálogo." };
    if (product.stockQty < item.qty) {
      return { error: `Estoque insuficiente para "${product.name}" (disponível: ${product.stockQty}).` };
    }
  }

  const saleItemsData = data.items.map((item) => {
    const product = productMap.get(item.productId)!;
    return {
      productId: product.id,
      productName: product.name,
      qty: item.qty,
      unitCostPrice: product.costPrice,
      unitSalePrice: product.salePrice,
      subtotal: Math.round(product.salePrice * item.qty * 100) / 100,
    };
  });

  const totalAmount = saleItemsData.reduce((s, i) => s + i.subtotal, 0);
  const totalCost = saleItemsData.reduce((s, i) => s + i.unitCostPrice * i.qty, 0);

  await prisma.$transaction(async (tx) => {
    const sale = await tx.sale.create({
      data: {
        userId: user.id,
        paymentMethod: data.paymentMethod,
        totalAmount,
        totalCost,
        customerName: data.paymentMethod === "FIADO" ? data.customerName : undefined,
        notes: data.notes,
        items: { create: saleItemsData },
      },
    });

    for (const item of data.items) {
      const product = productMap.get(item.productId)!;
      await tx.product.update({
        where: { id: product.id },
        data: { stockQty: { decrement: item.qty } },
      });
      await tx.stockMovement.create({
        data: { productId: product.id, type: "VENDA", qty: -item.qty, note: `Venda #${sale.id}` },
      });
    }

    if (data.paymentMethod === "FIADO") {
      const { totalWithInterest, installments } = calculateInstallments({
        totalAmount,
        interestPercent: data.interestPercent ?? 0,
        installmentsCount: data.installmentsCount!,
        firstDueDate: new Date(`${data.firstDueDate}T12:00:00`),
        intervalDays: data.intervalDays ?? 30,
      });

      await tx.fiadoDebt.create({
        data: {
          saleId: sale.id,
          customerName: data.customerName!,
          customerPhone: data.customerPhone!,
          interestPercent: data.interestPercent ?? 0,
          totalWithInterest,
          installmentsCount: data.installmentsCount!,
          installments: {
            create: installments.map((i) => ({
              number: i.number,
              dueDate: i.dueDate,
              amount: i.amount,
            })),
          },
        },
      });
    }
  });

  revalidatePath("/vendas");
  revalidatePath("/produtos");
  revalidatePath("/fiado");
  revalidatePath("/dashboard");
  redirect("/vendas");
}
