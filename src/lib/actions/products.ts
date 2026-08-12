"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const productSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do produto"),
  sku: z.string().trim().optional(),
  costPrice: z.coerce.number().min(0, "Custo não pode ser negativo"),
  salePrice: z.coerce.number().min(0, "Preço de venda não pode ser negativo"),
  stockQty: z.coerce.number().int("Estoque deve ser um número inteiro").min(0),
  minStock: z.coerce.number().int().min(0).default(0),
});

export type ProductActionResult = { error?: string } | undefined;

function parseForm(formData: FormData) {
  return productSchema.safeParse({
    name: formData.get("name"),
    sku: formData.get("sku") || undefined,
    costPrice: formData.get("costPrice"),
    salePrice: formData.get("salePrice"),
    stockQty: formData.get("stockQty"),
    minStock: formData.get("minStock") || 0,
  });
}

export async function createProductAction(
  _prev: ProductActionResult,
  formData: FormData
): Promise<ProductActionResult> {
  const user = await requireUser();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const product = await prisma.product.create({
    data: { ...parsed.data, userId: user.id },
  });

  if (product.stockQty > 0) {
    await prisma.stockMovement.create({
      data: { productId: product.id, type: "ENTRADA", qty: product.stockQty, note: "Estoque inicial" },
    });
  }

  revalidatePath("/produtos");
  redirect("/produtos");
}

export async function updateProductAction(
  productId: string,
  _prev: ProductActionResult,
  formData: FormData
): Promise<ProductActionResult> {
  const user = await requireUser();
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const existing = await prisma.product.findFirst({ where: { id: productId, userId: user.id } });
  if (!existing) {
    return { error: "Produto não encontrado." };
  }

  const diff = parsed.data.stockQty - existing.stockQty;

  await prisma.product.update({
    where: { id: productId },
    data: { ...parsed.data },
  });

  if (diff !== 0) {
    await prisma.stockMovement.create({
      data: {
        productId,
        type: "AJUSTE",
        qty: diff,
        note: "Ajuste manual via edição",
      },
    });
  }

  revalidatePath("/produtos");
  redirect("/produtos");
}

export async function deleteProductAction(productId: string) {
  const user = await requireUser();
  const existing = await prisma.product.findFirst({ where: { id: productId, userId: user.id } });
  if (!existing) return;

  const hasSales = await prisma.saleItem.findFirst({ where: { productId } });
  if (hasSales) {
    // Preserva histórico de vendas: inativa em vez de excluir.
    await prisma.product.update({ where: { id: productId }, data: { active: false } });
  } else {
    await prisma.product.delete({ where: { id: productId } });
  }

  revalidatePath("/produtos");
}

export async function adjustStockAction(productId: string, delta: number, note?: string) {
  const user = await requireUser();
  const existing = await prisma.product.findFirst({ where: { id: productId, userId: user.id } });
  if (!existing) return { error: "Produto não encontrado." };

  const newQty = existing.stockQty + delta;
  if (newQty < 0) return { error: "Estoque não pode ficar negativo." };

  await prisma.$transaction([
    prisma.product.update({ where: { id: productId }, data: { stockQty: newQty } }),
    prisma.stockMovement.create({
      data: {
        productId,
        type: "AJUSTE",
        qty: delta,
        note: note ?? "Ajuste manual",
      },
    }),
  ]);

  revalidatePath("/produtos");
  return {};
}
