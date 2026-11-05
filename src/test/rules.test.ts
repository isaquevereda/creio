import { describe, it, expect } from "vitest";
import { financeSummary } from "@/lib/finance";
import { leaderAlert, frequency, expandOccurrences } from "@/lib/metrics";

describe("regras CREIO", () => {
  it("saldo conta só movimentos realizados; previstos viram a pagar/receber", () => {
    const s = financeSummary([
      { tipo: "entrada", data: "2026-11-02", valor: 500, situacao: "realizado" },
      { tipo: "saida", data: "2026-11-03", valor: 200, situacao: "realizado" },
      { tipo: "entrada", data: "2026-12-01", valor: 100, situacao: "previsto" },
      { tipo: "saida", data: "2026-12-01", valor: 50, situacao: "previsto" },
    ], new Date("2026-11-05T12:00:00"));
    expect(s.saldo).toBe(300);
    expect(s.aReceber).toBe(100);
    expect(s.aPagar).toBe(50);
    expect(s.saldoPrevisto).toBe(350);
  });
  it("líder sem contato há 30+ dias entra em alerta", () => {
    const old = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10);
    expect(leaderAlert(undefined)).toBe("sem_contato");
    expect(leaderAlert({ lider_id: "a", data: old, status: "resolvido", created_at: "" })).toBe("atrasado");
  });
  it("aguardando confirmação não conta na frequência", () => {
    const f = frequency([{ lider_id: "a", status: "presente" }, { lider_id: "a", status: "aguardando" }, { lider_id: "a", status: "justificada" }]);
    expect(f.get("a")).toEqual({ total: 2, presente: 1, justificada: 1, nao_justificada: 0 });
  });
  it("atividade semanal se repete no mês", () => {
    const o = expandOccurrences([{ data: "2026-11-07", recorrencia: "semanal" }], new Date("2026-11-01"), new Date("2026-11-30"));
    expect(o.map((x) => x.ocorrencia)).toEqual(["2026-11-07", "2026-11-14", "2026-11-21", "2026-11-28"]);
  });
});
