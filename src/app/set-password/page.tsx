import { redirect } from "next/navigation";
import { SetPasswordForm } from "@/components/auth/SetPasswordForm";

export default async function SetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  if (!email) {
    redirect("/login");
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold text-zinc-900">Primeiro acesso</h1>
          <p className="mt-1 text-sm text-zinc-500">Defina sua senha para continuar</p>
        </div>
        <SetPasswordForm email={email} />
      </div>
    </div>
  );
}
