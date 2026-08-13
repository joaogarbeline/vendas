import "server-only";
import { Resend } from "resend";

const FROM = process.env.EMAIL_FROM ?? "Triade Performance <contato@performancetriade.com.br>";

function getClient() {
  if (!process.env.RESEND_API_KEY) return null;
  return new Resend(process.env.RESEND_API_KEY);
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const client = getClient();
  if (!client) {
    // Sem RESEND_API_KEY configurada (ex.: ambiente local): loga o link em vez de falhar,
    // pra dar pra testar o fluxo sem depender de e-mail de verdade.
    console.warn(`[email] RESEND_API_KEY não configurada — link de redefinição para ${to}: ${resetUrl}`);
    return;
  }

  await client.emails.send({
    from: FROM,
    to,
    subject: "Redefinição de senha",
    html: `
      <p>Recebemos um pedido para redefinir a senha da sua conta no Controle Financeiro.</p>
      <p><a href="${resetUrl}">Clique aqui para criar uma nova senha</a></p>
      <p>Esse link expira em 1 hora. Se você não pediu essa redefinição, pode ignorar este e-mail.</p>
    `,
  });
}
