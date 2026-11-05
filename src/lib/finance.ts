export type Mov = { tipo: string; data: string; valor: number | string; situacao: string };

/** Saldo considera apenas movimentos realizados; previstos alimentam contas a pagar/receber. */
export function financeSummary(movs: Mov[], now = new Date()) {
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  let saldo = 0, entMes = 0, saiMes = 0, aReceber = 0, aPagar = 0;
  for (const m of movs) {
    const v = Number(m.valor);
    const sign = m.tipo === "entrada" ? 1 : -1;
    if (m.situacao === "realizado") {
      saldo += sign * v;
      if (m.data.startsWith(ym)) m.tipo === "entrada" ? (entMes += v) : (saiMes += v);
    } else {
      m.tipo === "entrada" ? (aReceber += v) : (aPagar += v);
    }
  }
  return { saldo, entMes, saiMes, resultado: entMes - saiMes, aReceber, aPagar, saldoPrevisto: saldo + aReceber - aPagar };
}

export function cashflow(movs: Mov[], months = 6, now = new Date()) {
  const out: { mes: string; entradas: number; saidas: number; saldo: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const ms = movs.filter((m) => m.situacao === "realizado" && m.data.startsWith(ym));
    const e = ms.filter((m) => m.tipo === "entrada").reduce((s, m) => s + Number(m.valor), 0);
    const s = ms.filter((m) => m.tipo === "saida").reduce((s2, m) => s2 + Number(m.valor), 0);
    out.push({ mes: d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }), entradas: e, saidas: s, saldo: e - s });
  }
  return out;
}
