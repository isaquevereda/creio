import { DIAS_ALERTA_CONTATO, daysSince } from "./constants";

type Contato = { lider_id: string; data: string; status: string; created_at: string };

/** Último contato registrado por líder (o histórico completo é preservado). */
export function lastContactByLeader(contatos: Contato[]) {
  const m = new Map<string, Contato>();
  for (const c of contatos) {
    const cur = m.get(c.lider_id);
    if (!cur || c.data > cur.data || (c.data === cur.data && c.created_at > cur.created_at)) m.set(c.lider_id, c);
  }
  return m;
}

export type Alerta = "sem_contato" | "atrasado" | "pendente" | null;

/** Classifica se o líder precisa de acompanhamento. */
export function leaderAlert(last: Contato | undefined): Alerta {
  if (!last) return "sem_contato";
  const d = daysSince(last.data) ?? 0;
  if (d >= DIAS_ALERTA_CONTATO) return "atrasado";
  if (["aguardando", "nao_respondeu", "novo_contato"].includes(last.status)) return "pendente";
  return null;
}

type Presenca = { lider_id: string; status: string };
export function frequency(presencas: Presenca[]) {
  const m = new Map<string, { total: number; presente: number; justificada: number; nao_justificada: number }>();
  for (const p of presencas) {
    if (p.status === "aguardando") continue;
    const s = m.get(p.lider_id) ?? { total: 0, presente: 0, justificada: 0, nao_justificada: 0 };
    s.total++;
    if (p.status === "presente" || p.status === "representada") s.presente++;
    else if (p.status === "justificada") s.justificada++;
    else s.nao_justificada++;
    m.set(p.lider_id, s);
  }
  return m;
}

/** Expande atividades recorrentes em ocorrências dentro de um intervalo [from, to]. */
export function expandOccurrences<T extends { data: string; recorrencia: string }>(items: T[], from: Date, to: Date) {
  const out: (T & { ocorrencia: string })[] = [];
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  for (const it of items) {
    const start = new Date(it.data + "T12:00:00");
    if (it.recorrencia === "nenhuma" || !it.recorrencia) {
      if (start >= from && start <= to) out.push({ ...it, ocorrencia: it.data });
      continue;
    }
    const d = new Date(start);
    let guard = 0;
    while (d <= to && guard++ < 1000) {
      if (d >= from) out.push({ ...it, ocorrencia: iso(d) });
      if (it.recorrencia === "semanal") d.setDate(d.getDate() + 7);
      else if (it.recorrencia === "mensal") d.setMonth(d.getMonth() + 1);
      else d.setFullYear(d.getFullYear() + 1);
    }
  }
  return out.sort((a, b) => a.ocorrencia.localeCompare(b.ocorrencia));
}
