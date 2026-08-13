"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
  getCurrentUser,
  createPasswordResetToken,
  consumePasswordResetToken,
} from "@/lib/auth";
import { sendPasswordResetEmail } from "@/lib/email";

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

// Evita reenvio em rajada do e-mail de redefinição (mesmo motivo do bloqueio acima: em
// memória, processo único, sem Redis).
const lastResetRequest = new Map<string, number>();
const RESET_COOLDOWN_MS = 2 * 60 * 1000;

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

// Pede o e-mail de redefinição de senha. Responde sempre com sucesso (mesmo se o e-mail não
// existir ou o usuário estiver inativo/sem senha ainda), pra não revelar quais e-mails têm
// conta — só dispara o envio quando encontra um usuário ativo com senha já definida.
export async function requestPasswordResetAction(rawEmail: string): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) return { error: "E-mail inválido." };
  const email = parsed.data;

  const last = lastResetRequest.get(email);
  if (last && Date.now() - last < RESET_COOLDOWN_MS) {
    return {};
  }
  lastResetRequest.set(email, Date.now());

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.active && user.passwordHash) {
    const token = await createPasswordResetToken(user.id);
    const store = await headers();
    const host = store.get("host") ?? "localhost:3000";
    const proto = store.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    const resetUrl = `${proto}://${host}/reset-password?token=${token}`;

    await sendPasswordResetEmail(email, resetUrl).catch((err) => {
      console.error("[requestPasswordResetAction] falha ao enviar e-mail:", err);
    });
  }

  return {};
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

export async function resetPasswordWithTokenAction(
  token: string,
  password: string,
  confirmPassword: string
): Promise<ActionResult> {
  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedPassword.success) return { error: parsedPassword.error.issues[0].message };

  if (password !== confirmPassword) {
    return { error: "As senhas não coincidem." };
  }

  const user = await consumePasswordResetToken(token);
  if (!user) {
    return { error: "Link inválido ou expirado. Solicite uma nova redefinição." };
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  // Encerra sessões existentes: quem tinha acesso antes do reset não deveria continuar logado.
  await prisma.session.deleteMany({ where: { userId: user.id } });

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
