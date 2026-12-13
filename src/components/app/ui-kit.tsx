import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, Trash2, Pencil, Plus, FileDown, FileSpreadsheet, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Opt, Tone } from "@/lib/constants";
import { exportExcel, exportPDF, type Col } from "@/lib/export";

const toneCls: Record<Tone, string> = {
  default: "bg-primary/10 text-primary",
  success: "bg-success/15 text-success",
  warning: "bg-warning/20 text-warning-foreground",
  danger: "bg-destructive/12 text-destructive",
  info: "bg-info/15 text-info",
  muted: "bg-muted text-muted-foreground",
};

export function Pill({ tone = "default", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", toneCls[tone])}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-5 shadow-card", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, icon, tone = "default", hint }: { label: string; value: ReactNode; icon?: ReactNode; tone?: Tone; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        {icon && <span className={cn("rounded-lg p-2", toneCls[tone])}>{icon}</span>}
      </div>
      <p className="mt-2 font-display text-2xl font-bold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}

/* ---------- Formulário dirigido por configuração ---------- */
export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "time" | "datetime-local" | "textarea" | "select" | "checkbox" | "tel" | "file";
  options?: Opt[];
  required?: boolean;
  full?: boolean;
  placeholder?: string;
};

export function EntityDialog({
  open, onOpenChange, title, fields, initial, onSubmit, saving,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  fields: Field[];
  initial?: Record<string, unknown> | null;
  onSubmit: (v: Record<string, unknown>, files: Record<string, File>) => void | Promise<void>;
  saving?: boolean;
}) {
  const [v, setV] = useState<Record<string, unknown>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  useEffect(() => {
    if (open) {
      setV(initial ?? {});
      setFiles({});
    }
  }, [open, initial]);
  const set = (k: string, val: unknown) => setV((p) => ({ ...p, [k]: val }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">{title}</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const out: Record<string, unknown> = {};
            for (const f of fields) {
              if (f.type === "file") continue;
              let val = v[f.name];
              if (val === "" || val === undefined) val = f.type === "checkbox" ? false : null;
              if (f.type === "number" && val !== null) val = Number(val);
              out[f.name] = val;
            }
            if (initial?.id) out.id = initial.id;
            await onSubmit(out, files);
          }}
        >
          {fields.map((f) => (
            <div key={f.name} className={cn("space-y-1.5", (f.full || f.type === "textarea") && "sm:col-span-2")}>
              {f.type === "checkbox" ? (
                <label className="flex items-center gap-2 pt-6 text-sm">
                  <input type="checkbox" checked={Boolean(v[f.name])} onChange={(e) => set(f.name, e.target.checked)} className="size-4 accent-primary" />
                  {f.label}
                </label>
              ) : (
                <>
                  <Label>{f.label}{f.required && " *"}</Label>
                  {f.type === "textarea" ? (
                    <Textarea rows={3} value={String(v[f.name] ?? "")} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} required={f.required} />
                  ) : f.type === "select" ? (
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={String(v[f.name] ?? "")}
                      onChange={(e) => set(f.name, e.target.value)}
                      required={f.required}
                    >
                      <option value="">Selecione…</option>
                      {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : f.type === "file" ? (
                    <Input type="file" onChange={(e) => e.target.files?.[0] && setFiles((p) => ({ ...p, [f.name]: e.target.files![0] }))} />
                  ) : (
                    <Input
                      type={f.type ?? "text"}
                      step={f.type === "number" ? "any" : undefined}
                      value={String(v[f.name] ?? "")}
                      onChange={(e) => set(f.name, e.target.value)}
                      placeholder={f.placeholder}
                      required={f.required}
                    />
                  )}
                </>
              )}
            </div>
          ))}
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando…" : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Tabela com busca, filtros e exportação ---------- */
export type TCol<R> = { key: string; label: string; render?: (r: R) => ReactNode; text?: (r: R) => string; className?: string };

export function DataTable<R extends Record<string, any>>({
  rows, cols, onEdit, onDelete, onRowClick, filters, searchKeys, exportTitle, empty = "Nenhum registro encontrado.",
}: {
  rows: R[];
  cols: TCol<R>[];
  onEdit?: (r: R) => void;
  onDelete?: (r: R) => void;
  onRowClick?: (r: R) => void;
  filters?: { key: string; label: string; options: Opt[]; get?: (r: R) => string | null | undefined }[];
  searchKeys?: ((r: R) => string)[];
  exportTitle?: string;
  empty?: string;
}) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (term) {
        const hay = (searchKeys ?? cols.map((c) => (x: R) => (c.text ? c.text(x) : String(x[c.key] ?? "")))).map((fn) => fn(r)).join(" ").toLowerCase();
        if (!hay.includes(term)) return false;
      }
      for (const fl of filters ?? []) {
        const want = f[fl.key];
        if (want && (fl.get ? fl.get(r) : r[fl.key]) !== want) return false;
      }
      return true;
    });
  }, [rows, q, f, filters, cols, searchKeys]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const col = cols.find((c) => c.key === sort.key);
    if (!col) return filtered;
    const val = (r: R) => {
      const raw = r[col.key];
      if (typeof raw === "number") return raw;
      return col.text ? col.text(r) : String(raw ?? "");
    };
    const mult = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * mult;
      return String(va).localeCompare(String(vb), "pt-BR", { numeric: true, sensitivity: "base" }) * mult;
    });
  }, [filtered, sort, cols]);

  const toggleSort = (key: string) =>
    setSort((prev) => (prev?.key !== key ? { key, dir: "asc" } : prev.dir === "asc" ? { key, dir: "desc" } : null));

  const exportCols: Col[] = cols.map((c) => ({ key: c.key, label: c.label, fmt: (_v, row) => (c.text ? c.text(row as R) : String((row as R)[c.key] ?? "")) }));

  return (
    <div className="rounded-xl border bg-card shadow-card">
      <div className="flex flex-col gap-2 border-b p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Pesquisar…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {filters?.map((fl) => (
          <select key={fl.key} className="h-9 rounded-md border border-input bg-background px-3 text-sm" value={f[fl.key] ?? ""} onChange={(e) => setF((p) => ({ ...p, [fl.key]: e.target.value }))}>
            <option value="">{fl.label}: todos</option>
            {fl.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
        {exportTitle && (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => exportPDF(exportTitle, exportCols, sorted)}><FileDown /> PDF</Button>
            <Button size="sm" variant="outline" onClick={() => exportExcel(exportTitle, exportCols, sorted)}><FileSpreadsheet /> Excel</Button>
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              {cols.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className={cn("group inline-flex items-center gap-1 text-left uppercase hover:text-foreground", active && "text-foreground")}
                    >
                      <span>{c.label}</span>
                      {active ? (
                        sort.dir === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />
                      ) : (
                        <ArrowUpDown className="size-3.5 opacity-0 transition-opacity group-hover:opacity-60" />
                      )}
                    </button>
                  </th>
                );
              })}
              {(onEdit || onDelete) && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.id ?? i} className={cn("border-b last:border-0 hover:bg-muted/40", onRowClick && "cursor-pointer")} onClick={() => onRowClick?.(r)}>
                {cols.map((c) => <td key={c.key} className={cn("px-4 py-3", c.className)}>{c.render ? c.render(r) : String(r[c.key] ?? "—")}</td>)}
                {(onEdit || onDelete) && (
                  <td className="px-2 py-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    {onEdit && <Button size="icon" variant="ghost" onClick={() => onEdit(r)} aria-label="Editar"><Pencil /></Button>}
                    {onDelete && (
                      <Button size="icon" variant="ghost" aria-label="Excluir" onClick={() => confirm("Confirma a exclusão deste registro?") && onDelete(r)}>
                        <Trash2 className="text-destructive" />
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <Empty>{empty}</Empty>}
      </div>
      <div className="border-t px-4 py-2 text-xs text-muted-foreground">{filtered.length} de {rows.length} registros</div>
    </div>
  );
}

export function NewButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <Button onClick={onClick}><Plus /> {children}</Button>;
}
