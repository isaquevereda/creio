import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Church, Users, Network } from "lucide-react";
import { toast } from "sonner";
import { FUNCOES_EQUIPE } from "@/lib/constants";
import { getCadastroOptions, submitCadastro } from "@/lib/cadastro.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Cadastro — Gestão CREIO" },
      { name: "description", content: "Atualização cadastral de líderes, equipe interna e coordenação setorial do CREIO." },
    ],
  }),
  component: CadastroPage,
});

type Tipo = "lider" | "equipe" | "coordenacao";

function CadastroPage() {
  const [loadingOpts, setLoadingOpts] = useState(true);
  const [congs, setCongs] = useState<{ id: string; nome: string }[]>([]);
  const [lideres, setLideres] = useState<{ id: string; nome: string; congregacao_id: string | null; posicao: string }[]>([]);
  const [equipe, setEquipe] = useState<{ id: string; nome: string; categoria: string; funcao: string | null; area: string | null }[]>([]);

  const [tipo, setTipo] = useState<Tipo>("lider");
  const [congId, setCongId] = useState("");
  const [liderId, setLiderId] = useState("");
  const [posicao, setPosicao] = useState<"1" | "2">("1");
  const [equipeId, setEquipeId] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [funcao, setFuncao] = useState("");
  const [area, setArea] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"updated" | "created" | null>(null);

  useEffect(() => {
    getCadastroOptions()
      .then((res) => {
        setCongs(res.congregacoes);
        setLideres(res.lideres);
        setEquipe(res.equipe);
      })
      .catch((e) => toast.error(e?.message ?? "Erro ao carregar opções"))
      .finally(() => setLoadingOpts(false));
  }, []);

  const lideresDaCong = useMemo(
    () => lideres.filter((l) => l.congregacao_id === congId),
    [lideres, congId],
  );

  const equipeDaCat = useMemo(
    () => equipe.filter((e) => e.categoria === (tipo === "coordenacao" ? "coordenacao" : "interna")),
    [equipe, tipo],
  );

  const selectCong = (id: string) => {
    setCongId(id);
    setLiderId("");
    setNome("");
    const list = lideres.filter((l) => l.congregacao_id === id);
    if (list.length === 1) {
      setLiderId(list[0].id);
      setNome(list[0].nome);
      setPosicao(list[0].posicao === "2" ? "2" : "1");
    } else if (list.length === 0) {
      setPosicao("1");
    }
  };

  const selectLider = (id: string) => {
    setLiderId(id);
    const found = lideresDaCong.find((l) => l.id === id);
    if (found) {
      setNome(found.nome);
      setPosicao(found.posicao === "2" ? "2" : "1");
    } else {
      setNome("");
      setPosicao(lideresDaCong.some((l) => l.posicao !== "2") ? "2" : "1");
    }
  };

  const selectEquipeMember = (id: string) => {
    setEquipeId(id);
    const found = equipeDaCat.find((e) => e.id === id);
    if (found) {
      setNome(found.nome);
      setFuncao(found.funcao ?? "");
      setArea(found.area ?? "");
    } else {
      setNome("");
      setFuncao("");
      setArea("");
    }
  };

  const resetForm = () => {
    setDone(null);
    setCongId("");
    setLiderId("");
    setEquipeId("");
    setNome("");
    setEmail("");
    setSenha("");
    setDataNascimento("");
    setWhatsapp("");
    setTelefone("");
    setDataInicio("");
    setFuncao("");
    setArea("");
    setObservacoes("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await submitCadastro({
        data: {
          tipo,
          nome,
          email,
          senha,
          data_nascimento: tipo === "lider" ? dataNascimento : undefined,
          whatsapp,
          telefone,
          congregacao_id: tipo === "lider" ? congId : undefined,
          lider_id: tipo === "lider" && liderId && liderId !== "__new__" ? liderId : undefined,
          posicao: tipo === "lider" ? posicao : undefined,
          data_inicio: tipo === "lider" ? dataInicio : undefined,
          equipe_id: tipo !== "lider" && equipeId && equipeId !== "__new__" ? equipeId : undefined,
          funcao: tipo !== "lider" ? funcao : undefined,
          area: tipo !== "lider" ? area : undefined,
          observacoes,
        },
      });
      setDone(res.mode);
      toast.success("Cadastro enviado com sucesso!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar cadastro");
    } finally {
      setBusy(false);
    }
  };

  const selCls = "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 rounded-2xl bg-brand p-6 text-primary-foreground shadow-card">
          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-xl bg-white px-3.5 py-2 shadow-sm">
              <img src="/creio-logo.png" alt="CREIO São Bernardo do Campo" className="h-10 w-auto object-contain" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/75">CREIO Setor 29 — SBC</p>
              <h1 className="font-display text-2xl font-bold">Atualização Cadastral</h1>
            </div>
          </div>
          <p className="mt-2 text-sm text-primary-foreground/80">
            Preencha ou atualize seus dados para mantermos o contato e a organização do setor sempre em dia.
          </p>
        </div>

        {done ? (
          <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <h2 className="mt-4 font-display text-xl font-bold">
              {done === "updated" ? "Cadastro atualizado com sucesso!" : "Cadastro registrado com sucesso!"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Obrigado! Seus dados já foram salvos no sistema da Coordenação Setorial do CREIO.
            </p>
            <Button className="mt-6" variant="outline" onClick={resetForm}>
              Fazer outro cadastro
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border bg-card p-6 shadow-card">
            <div>
              <Label className="mb-2 block">Qual é a sua atuação no CREIO? *</Label>
              <div className="grid gap-3 sm:grid-cols-3">
                {([
                  { id: "lider", label: "Líder de congregação", icon: Church },
                  { id: "equipe", label: "Equipe interna", icon: Users },
                  { id: "coordenacao", label: "Coordenação setorial", icon: Network },
                ] as const).map((item) => {
                  const Icon = item.icon;
                  const active = tipo === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTipo(item.id);
                        setLiderId("");
                        setEquipeId("");
                        setNome("");
                      }}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-xl border p-4 text-center text-sm font-medium transition-colors",
                        active ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted/50",
                      )}
                    >
                      <Icon className="size-5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {loadingOpts ? (
              <p className="text-sm text-muted-foreground">Carregando lista de congregações e equipes…</p>
            ) : tipo === "lider" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Sua congregação *</Label>
                  <select className={selCls} value={congId} onChange={(e) => selectCong(e.target.value)} required>
                    <option value="">Selecione a congregação…</option>
                    {congs.map((c) => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </select>
                </div>

                {congId && (
                  <div className="space-y-1.5">
                    <Label>Identifique seu nome na congregação</Label>
                    <select className={selCls} value={liderId} onChange={(e) => selectLider(e.target.value)}>
                      <option value="">
                        {lideresDaCong.length > 0 ? "Selecione seu nome ou cadastre novo…" : "Sem líder pré-cadastrado (novo cadastro)"}
                      </option>
                      {lideresDaCong.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.nome} ({l.posicao === "2" ? "2º Líder" : "1º Líder"})
                        </option>
                      ))}
                      <option value="__new__">Outro / Não estou na lista</option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Se o seu nome já aparecer acima, selecione para atualizar seu cadastro sem duplicar.
                    </p>
                  </div>
                )}

                {congId && (liderId === "__new__" || lideresDaCong.length === 0) && (
                  <div className="space-y-1.5">
                    <Label>Posição na congregação</Label>
                    <select className={selCls} value={posicao} onChange={(e) => setPosicao(e.target.value === "2" ? "2" : "1")}>
                      <option value="1">1º Líder</option>
                      <option value="2">2º Líder</option>
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Seu nome já está pré-cadastrado?</Label>
                  <select className={selCls} value={equipeId} onChange={(e) => selectEquipeMember(e.target.value)}>
                    <option value="">Selecione seu nome ou cadastre novo…</option>
                    {equipeDaCat.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome}{m.funcao ? ` — ${m.funcao}` : ""}
                      </option>
                    ))}
                    <option value="__new__">Outro / Não estou na lista</option>
                  </select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Subgrupo / Função</Label>
                    <select className={selCls} value={funcao} onChange={(e) => setFuncao(e.target.value)}>
                      <option value="">Selecione…</option>
                      {[...FUNCOES_EQUIPE, "Coordenador setorial"].map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Área de atuação</Label>
                    <Input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Ex.: Mídia, Regência, Secretaria…" />
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Nome completo *</Label>
                <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Digite seu nome completo" required />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp (com DDD) *</Label>
                <Input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(11) 99999-9999" required />
              </div>
              {tipo === "lider" ? (
                <>
                  <div className="space-y-1.5">
                    <Label>Telefone alternativo</Label>
                    <Input type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(11) 99999-9999" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Data de nascimento *</Label>
                    <Input type="date" value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Assumiu a liderança em</Label>
                    <Input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                  </div>
                </>
              ) : null}
              <div className="space-y-1.5">
                <Label>E-mail para acesso ao sistema {tipo === "lider" ? "*" : "(opcional)"}</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seuemail@exemplo.com" required={tipo === "lider"} />
              </div>
              <div className="space-y-1.5">
                <Label>Senha de acesso (mín. 6 caracteres) {tipo === "lider" ? "*" : "(opcional)"}</Label>
                <Input type="password" minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••" required={tipo === "lider"} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Observações / Disponibilidade</Label>
                <Textarea rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Informações adicionais que gostaria de compartilhar…" />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={busy || loadingOpts}>
              {busy ? "Enviando…" : "Enviar cadastro"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
