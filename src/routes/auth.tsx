import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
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
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("E-mail ou senha inválidos");
      else navigate({ to: "/dashboard" });
    } else {
      const { error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: window.location.origin, data: { nome } },
      });
      if (error) toast.error(error.message);
      else {
        toast.success("Conta criada! Confirme seu e-mail para entrar.");
        setMode("in");
      }
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-accent font-display text-xl font-black text-accent-foreground">C</div>
          <span className="font-display text-lg font-bold tracking-wide">GESTÃO CREIO</span>
        </div>
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight">Congresso de Evangelismo e Integração de Adolescentes</h1>
          <p className="mt-4 max-w-md text-primary-foreground/80">Líderes, congregações, reuniões, adolescentes e finanças do setor em um só lugar.</p>
        </div>
        <p className="text-xs text-primary-foreground/60">© CREIO — Gestão setorial</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div>
            <h2 className="text-2xl font-bold">{mode === "in" ? "Entrar" : "Criar conta"}</h2>
            <p className="text-sm text-muted-foreground">{mode === "in" ? "Acesse com seu e-mail e senha." : "Após o cadastro, o administrador libera seu acesso."}</p>
          </div>
          {mode === "up" && (
            <div className="space-y-1.5"><Label>Nome completo</Label><Input value={nome} onChange={(e) => setNome(e.target.value)} required /></div>
          )}
          <div className="space-y-1.5"><Label>E-mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label>Senha</Label><Input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <Button className="w-full" disabled={busy}>{busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Cadastrar"}</Button>
          <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-center text-sm text-primary hover:underline">
            {mode === "in" ? "Ainda não tem conta? Cadastre-se" : "Já tem conta? Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
