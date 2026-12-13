import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/recuperar-senha")({
  head: () => ({
    meta: [
      { title: "Recuperar senha — Gestão CREIO" },
      { name: "description", content: "Recupere sua senha com código enviado para o seu e-mail." },
    ],
  }),
  component: RecuperarSenhaPage,
});

function RecuperarSenhaPage() {
  const [step, setStep] = useState<"request" | "verify" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setStep("reset");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/recuperar-senha`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Código / link de recuperação enviado para o seu e-mail!");
    setStep("verify");
  };

  const verifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("A nova senha deve ter pelo menos 6 caracteres");
      return;
    }
    if (password !== confirm) {
      toast.error("As senhas não coincidem");
      return;
    }
    setBusy(true);
    if (step === "verify") {
      const { error: vErr } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.trim(),
        type: "recovery",
      });
      if (vErr) {
        setBusy(false);
        toast.error("Código inválido ou expirado");
        return;
      }
    }
    const { error: uErr } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (uErr) {
      toast.error(uErr.message);
      return;
    }
    toast.success("Senha alterada com sucesso!");
    setStep("done");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-8">
      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-6 shadow-card sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="/creio-logo.png" alt="CREIO São Bernardo do Campo" className="h-12 w-auto object-contain" />
          <h1 className="font-display text-2xl font-bold">Recuperar senha</h1>
        </div>

        {step === "request" && (
          <form onSubmit={sendCode} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Informe o e-mail cadastrado. Enviaremos um código (e link) de recuperação para você redefinir sua senha.
            </p>
            <div className="space-y-1.5">
              <Label>E-mail cadastrado</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seuemail@exemplo.com" required />
            </div>
            <Button className="w-full" disabled={busy}>
              <Mail /> {busy ? "Enviando…" : "Enviar código no e-mail"}
            </Button>
          </form>
        )}

        {(step === "verify" || step === "reset") && (
          <form onSubmit={verifyAndReset} className="space-y-4">
            {step === "verify" && (
              <>
                <p className="text-sm text-muted-foreground">
                  Digite o código enviado para <b>{email}</b> e escolha sua nova senha.
                </p>
                <div className="space-y-1.5">
                  <Label>Código recebido no e-mail</Label>
                  <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ex.: 123456" required />
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <Label>Nova senha (mín. 6 caracteres)</Label>
              <Input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Confirmar nova senha</Label>
              <Input type="password" minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
            </div>
            <Button className="w-full" disabled={busy}>
              <KeyRound /> {busy ? "Salvando…" : "Redefinir senha"}
            </Button>
            {step === "verify" && (
              <button type="button" onClick={() => setStep("request")} className="w-full text-center text-xs text-primary hover:underline">
                Reenviar código ou trocar e-mail
              </button>
            )}
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <p className="text-sm text-muted-foreground">Sua senha foi atualizada. Você já pode acessar o sistema normalmente.</p>
            <Button className="w-full" onClick={() => navigate({ to: "/auth" })}>Ir para o login</Button>
          </div>
        )}

        <div className="border-t pt-4 text-center">
          <Link to="/auth" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Voltar ao login
          </Link>
        </div>
      </div>
    </div>
  );
}
