import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Gestão CREIO" },
      { name: "description", content: "Acesso à plataforma de gestão setorial do CREIO." },
      { property: "og:title", content: "Entrar — Gestão CREIO" },
      { property: "og:description", content: "Acesso à plataforma de gestão setorial do CREIO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) toast.error("E-mail ou senha inválidos");
    else navigate({ to: "/" });
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand p-12 text-primary-foreground lg:flex">
        <div className="inline-flex w-fit rounded-2xl bg-white px-5 py-3 shadow-md">
          <img src="/creio-logo.png" alt="CREIO São Bernardo do Campo" className="h-14 w-auto object-contain" />
        </div>
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight">GESTÃO SETORIAL CREIO SBC</h1>
          <p className="mt-3 text-sm text-primary-foreground/80">Plataforma integrada de congregações, líderes, adolescentes e equipe do setor.</p>
        </div>
        <p className="text-xs text-primary-foreground/60">© CREIO São Bernardo do Campo — Gestão setorial</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex flex-col items-center gap-3 lg:hidden">
            <img src="/creio-logo.png" alt="CREIO São Bernardo do Campo" className="h-14 w-auto object-contain" />
            <h1 className="text-center font-display text-2xl font-bold leading-tight">GESTÃO CREIO SBC</h1>
          </div>
          <form onSubmit={submit} className="w-full max-w-sm space-y-4">
            <div>
              <h2 className="text-2xl font-bold">Entrar</h2>
              <p className="text-sm text-muted-foreground">Acesse com o e-mail e a senha fornecidos pelo administrador.</p>
            </div>
            <div className="space-y-1.5"><Label>E-mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div className="space-y-1.5"><Label>Senha</Label><Input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            <Button className="w-full" disabled={busy}>{busy ? "Aguarde…" : "Entrar"}</Button>
            <div className="text-center">
              <Link to="/recuperar-senha" className="text-xs font-medium text-primary hover:underline">
                Esqueci minha senha
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
