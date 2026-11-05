import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Users, Church } from "lucide-react";
import { useList } from "@/lib/data";
import { useAuth } from "@/lib/auth";

export function GlobalSearch() {
  const { has } = useAuth();
  const enabled = has("admin", "coord_geral", "coord_setorial", "secretaria");
  const lideres = useList("lideres", "id,nome");
  const congs = useList("congregacoes", "id,nome");
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  if (!enabled) return <div className="flex-1" />;
  const t = q.trim().toLowerCase();
  const res = t
    ? [
        ...(lideres.data ?? []).filter((l) => l.nome.toLowerCase().includes(t)).slice(0, 5).map((l) => ({ ...l, kind: "lider" as const })),
        ...(congs.data ?? []).filter((c) => c.nome.toLowerCase().includes(t)).slice(0, 5).map((c) => ({ ...c, kind: "cong" as const })),
      ]
    : [];
  return (
    <div className="relative max-w-md flex-1">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Pesquisa rápida de líderes e congregações…"
        className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
      {res.length > 0 && (
        <div className="absolute mt-1 w-full overflow-hidden rounded-lg border bg-popover shadow-card">
          {res.map((r) => (
            <button
              key={r.kind + r.id}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
              onClick={() => {
                setQ("");
                if (r.kind === "lider") navigate({ to: "/lideres/$id", params: { id: r.id } });
                else navigate({ to: "/congregacoes/$id", params: { id: r.id } });
              }}
            >
              {r.kind === "lider" ? <Users className="size-4 text-primary" /> : <Church className="size-4 text-accent-foreground" />}
              {r.nome}
              <span className="ml-auto text-xs text-muted-foreground">{r.kind === "lider" ? "Líder" : "Congregação"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
