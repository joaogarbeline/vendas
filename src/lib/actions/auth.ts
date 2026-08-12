"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword, getCurrentUser } from "@/lib/auth";

type ActionResult = { error?: string } | undefined;

// Bloqueio simples de força bruta em memória (processo único, sem Redis).
const failedAttempts = new Map<string, { count: number; blockedUntil?: number }>();
const MAX_ATTEMPTS = 5;
const BLOCK_MS = 15 * 60 * 1000;

function checkBlocked(email: string) {
  const entry = failedAttempts.get(email);
  if (entry?.blockedUntil && entry.blockedUntil > Date.now()) {
    return true;
  }
  return false;
}

function registerFailure(email: string) {
  const entry = failedAttempts.get(email) ?? { count: 0 };
  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = Date.now() + BLOCK_MS;
    entry.count = 0;
  }
  failedAttempts.set(email, entry);
}

function clearFailures(email: string) {
  failedAttempts.delete(email);
}

const emailSchema = z.string().trim().toLowerCase().email("E-mail inválido");

export async function checkEmailAction(rawEmail: string): Promise<
  { status: "not_found" } | { status: "needs_password" } | { status: "has_password" } | { status: "invalid" }
> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) return { status: "invalid" };

  const user = await prisma.user.findUnique({ where: { email: parsed.data } });
  if (!user || !user.active) return { status: "not_found" };
  if (!user.passwordHash) return { status: "needs_password" };
  return { status: "has_password" };
}

export async function loginAction(rawEmail: string, password: string): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) return { error: "E-mail inválido." };
  const email = parsed.data;

  if (checkBlocked(email)) {
    return { error: "Muitas tentativas. Tente novamente em alguns minutos." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active || !user.passwordHash) {
    registerFailure(email);
    return { error: "E-mail ou senha inválidos." };
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    registerFailure(email);
    return { error: "E-mail ou senha inválidos." };
  }

  clearFailures(email);
  await createSession(user.id);
  redirect("/dashboard");
}

const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres");

export async function setPasswordAction(
  rawEmail: string,
  password: string,
  confirmPassword: string
): Promise<ActionResult> {
  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) return { error: "E-mail inválido." };

  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedPassword.success) return { error: parsedPassword.error.issues[0].message };

  if (password !== confirmPassword) {
    return { error: "As senhas não coincidem." };
  }

  const user = await prisma.user.findUnique({ where: { email: parsedEmail.data } });
  if (!user || !user.active) {
    return { error: "Usuário não encontrado. Fale com o administrador." };
  }
  if (user.passwordHash) {
    return { error: "Este usuário já tem senha definida. Faça login normalmente." };
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  await createSession(user.id);
  redirect("/dashboard");
}

export async function changePasswordAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const user = await getCurrentUser();
  if (!user || !user.passwordHash) {
    return { error: "Sessão inválida." };
  }

  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) return { error: "Senha atual incorreta." };

  const parsedPassword = passwordSchema.safeParse(newPassword);
  if (!parsedPassword.success) return { error: parsedPassword.error.issues[0].message };

  if (newPassword !== confirmPassword) {
    return { error: "As senhas não coincidem." };
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  return {};
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
