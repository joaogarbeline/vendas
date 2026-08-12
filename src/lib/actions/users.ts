"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type UserActionResult = { error?: string } | undefined;

const emailSchema = z.string().trim().toLowerCase().email("E-mail inválido");

export async function createUserAction(
  _prev: UserActionResult,
  formData: FormData
): Promise<UserActionResult> {
  await requireAdmin();

  const parsedEmail = emailSchema.safeParse(formData.get("email"));
  if (!parsedEmail.success) return { error: "E-mail inválido." };

  const role = formData.get("role") === "ADMIN" ? "ADMIN" : "USER";

  const existing = await prisma.user.findUnique({ where: { email: parsedEmail.data } });
  if (existing) return { error: "Já existe um usuário com este e-mail." };

  await prisma.user.create({
    data: { email: parsedEmail.data, role, passwordHash: null },
  });

  revalidatePath("/usuarios");
  return {};
}

export async function resetUserPasswordAction(userId: string) {
  await requireAdmin();

  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) return { error: "Usuário não encontrado." };

  await prisma.user.update({ where: { id: userId }, data: { passwordHash: null } });

  revalidatePath("/usuarios");
  return {};
}

export async function setUserActiveAction(userId: string, active: boolean) {
  const admin = await requireAdmin();
  if (admin.id === userId && !active) {
    return { error: "Você não pode desativar a si mesmo." };
  }

  await prisma.user.update({ where: { id: userId }, data: { active } });
  if (!active) {
    // Encerra sessões ativas do usuário desativado.
    await prisma.session.deleteMany({ where: { userId } });
  }

  revalidatePath("/usuarios");
  return {};
}
