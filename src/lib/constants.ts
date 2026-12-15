export type Opt = { value: string; label: string; tone?: Tone };
export type Tone = "default" | "success" | "warning" | "danger" | "info" | "muted";

export const ROLES: Opt[] = [
  { value: "admin", label: "Administrador geral" },
  { value: "coord_geral", label: "Coordenação geral" },
  { value: "coord_setorial", label: "Coordenador setorial" },
  { value: "secretaria", label: "Secretaria" },
  { value: "tesouraria", label: "Tesouraria" },
  { value: "equipe", label: "Equipe interna" },
  { value: "colaborador", label: "Acesso limitado" },
  { value: "lider_cong", label: "Líder de congregação" },
];

export const STATUS_LIDER: Opt[] = [
  { value: "ativo", label: "Ativo", tone: "success" },
  { value: "inativo", label: "Inativo", tone: "muted" },
  { value: "afastado", label: "Afastado", tone: "warning" },
];

export const POSICAO_LIDER: Opt[] = [
  { value: "1", label: "1º Líder", tone: "info" },
  { value: "2", label: "2º Líder", tone: "muted" },
];

export const SITUACAO_CONG: Opt[] = [
  { value: "regular", label: "Trabalho regular", tone: "success" },
  { value: "acompanhar", label: "Precisa de acompanhamento", tone: "warning" },
  { value: "sem_lider", label: "Sem líder / A estruturar", tone: "danger" },
  { value: "inativo", label: "Inativo", tone: "muted" },
];

export const STATUS_CONTATO: Opt[] = [
  { value: "aguardando", label: "Aguardando retorno", tone: "warning" },
  { value: "respondido", label: "Respondido", tone: "info" },
  { value: "realizado", label: "Contato realizado", tone: "success" },
  { value: "nao_respondeu", label: "Não respondeu", tone: "danger" },
  { value: "novo_contato", label: "Necessita de novo contato", tone: "warning" },
  { value: "resolvido", label: "Assunto resolvido", tone: "success" },
];

export const MEIO_CONTATO: Opt[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "ligacao", label: "Ligação" },
  { value: "presencial", label: "Presencial" },
  { value: "reuniao", label: "Reunião" },
];

export const STATUS_PRESENCA: Opt[] = [
  { value: "presente", label: "Presente", tone: "success" },
  { value: "representada", label: "Representante presente", tone: "info" },
  { value: "ausente", label: "Ausente", tone: "danger" },
  { value: "justificada", label: "Falta justificada", tone: "info" },
  { value: "nao_justificada", label: "Falta não justificada", tone: "danger" },
  { value: "aguardando", label: "Aguardando confirmação", tone: "muted" },
];

export const SITUACAO_ADOL: Opt[] = [
  { value: "ativo", label: "Ativo", tone: "success" },
  { value: "afastado", label: "Afastado", tone: "warning" },
  { value: "visitante", label: "Visitante", tone: "info" },
];

export const SIM_NAO: Opt[] = [
  { value: "sim", label: "Sim", tone: "success" },
  { value: "nao", label: "Não", tone: "muted" },
];

export const TIPO_ATIVIDADE: Opt[] = [
  { value: "reuniao_lideranca", label: "Reunião de liderança", tone: "info" },
  { value: "culto", label: "Culto de adolescentes", tone: "default" },
  { value: "ensaio", label: "Ensaio", tone: "muted" },
  { value: "congresso", label: "Congresso", tone: "warning" },
  { value: "evento", label: "Evento", tone: "warning" },
  { value: "evangelismo", label: "Trabalho evangelístico", tone: "success" },
  { value: "encontro", label: "Encontro de adolescentes", tone: "success" },
  { value: "data_importante", label: "Data importante", tone: "danger" },
  { value: "prazo", label: "Prazo / compromisso", tone: "danger" },
];

export const RECORRENCIA: Opt[] = [
  { value: "nenhuma", label: "Única" },
  { value: "semanal", label: "Semanal" },
  { value: "mensal", label: "Mensal (mesmo dia)" },
  { value: "anual", label: "Anual" },
];

export const ORIGEM_ENTRADA = ["Contribuições", "Ofertas", "Patrocínios", "Inscrições de eventos", "Arrecadações", "Campanhas financeiras", "Outras receitas"];
export const CATEGORIA_SAIDA = ["Eventos", "Materiais", "Transporte", "Alimentação", "Mídia e comunicação", "Logística", "Manutenção", "Outras despesas"];
export const FORMA_PAGAMENTO = ["PIX", "Dinheiro", "Transferência", "Cartão", "Boleto", "Outro"];
export const FUNCOES_EQUIPE = ["Coordenador geral", "Coordenador auxiliar", "Vice-coordenador", "Secretaria", "Tesouraria", "Comunicação e mídia", "Regência", "Músicos", "Eventos e Decoração", "Logística", "Organização de eventos", "Equipe de apoio"];

export const toOpts = (a: string[]): Opt[] => a.map((v) => ({ value: v, label: v }));
export const labelOf = (opts: Opt[], v?: string | null) => opts.find((o) => o.value === v)?.label ?? v ?? "—";
export const toneOf = (opts: Opt[], v?: string | null): Tone => opts.find((o) => o.value === v)?.tone ?? "default";

/** Dias sem contato a partir dos quais o líder entra em alerta. */
export const DIAS_ALERTA_CONTATO = 30;

export const brl = (n: number | string | null | undefined) =>
  Number(n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const fmtDate = (d?: string | null) => {
  if (!d) return "—";
  const s = d.length === 10 ? d + "T12:00:00" : d;
  return new Date(s).toLocaleDateString("pt-BR");
};
export const fmtDateTime = (d?: string | null) =>
  d ? new Date(d).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

export const daysSince = (d?: string | null) => {
  if (!d) return null;
  const ms = Date.now() - new Date(d.length === 10 ? d + "T12:00:00" : d).getTime();
  return Math.floor(ms / 86400000);
};
