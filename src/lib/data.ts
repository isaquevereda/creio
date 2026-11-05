import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type TableName = keyof Database["public"]["Tables"];
export type Row<T extends TableName> = Database["public"]["Tables"][T]["Row"];

/* eslint-disable @typescript-eslint/no-explicit-any */
const db = supabase as any;

/** Lista uma tabela inteira (com select opcional para relacionamentos). */
export function useList<T extends TableName>(table: T, select = "*", order = "created_at", ascending = false) {
  return useQuery({
    queryKey: [table, select, order, ascending],
    queryFn: async () => {
      const { data, error } = await db.from(table).select(select).order(order, { ascending }).limit(5000);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
}

export function useSave(table: TableName, msg = "Registro salvo") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { id, ...rest } = values;
      const q = id ? db.from(table).update(rest).eq("id", id) : db.from(table).insert(rest);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success(msg);
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao salvar"),
  });
}

export function useRemove(table: TableName) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success("Registro excluído");
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao excluir"),
  });
}

const RT_TABLES = ["equipe", "congregacoes", "lideres", "contatos", "reunioes", "presencas", "adolescentes", "contagens", "atividades", "movimentos", "acoes_financeiras"];

/** Mantém todos os módulos sincronizados em tempo real. */
export function useRealtimeSync() {
  const qc = useQueryClient();
  useEffect(() => {
    let ch = supabase.channel(`sync-${Math.random().toString(36).slice(2)}`);
    for (const t of RT_TABLES) {
      ch = ch.on("postgres_changes", { event: "*", schema: "public", table: t }, () => qc.invalidateQueries({ queryKey: [t] }));
    }
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);
}

export async function uploadFile(file: File, folder: string) {
  const path = `${folder}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
  const { error } = await supabase.storage.from("arquivos").upload(path, file);
  if (error) throw error;
  return path;
}

export async function openFile(path: string) {
  const { data, error } = await supabase.storage.from("arquivos").createSignedUrl(path, 300);
  if (error) {
    toast.error(error.message);
    return;
  }
  window.open(data.signedUrl, "_blank");
}

export async function signedUrl(path: string) {
  const { data } = await supabase.storage.from("arquivos").createSignedUrl(path, 3600);
  return data?.signedUrl;
}
