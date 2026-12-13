import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { isCongregationOnly } from "./access";

export type Role = "admin" | "coord_geral" | "coord_setorial" | "secretaria" | "tesouraria" | "equipe" | "colaborador" | "lider_cong";

type AuthCtx = {
  user: User | null;
  roles: Role[];
  loading: boolean;
  has: (...r: Role[]) => boolean;
  isGeneral: boolean;
  canMeetings: boolean;
  canFinance: boolean;
  canViewFinance: boolean;
  /** Usuário exclusivamente líder de congregação (ambiente individual). */
  isCongLeader: boolean;
  congId: string | null;
  liderId: string | null;
  refresh: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [vinc, setVinc] = useState<{ congregacao_id: string; lider_id: string | null } | null>(null);

  const load = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
    if (data.user) {
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      setRoles((r ?? []).map((x) => x.role as Role));
      const { data: v } = await supabase.from("vinculos_congregacao").select("congregacao_id,lider_id").eq("user_id", data.user.id).maybeSingle();
      setVinc(v ?? null);
    } else {
      setRoles([]);
      setVinc(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "SIGNED_OUT" || e === "USER_UPDATED") setTimeout(load, 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const has = (...r: Role[]) => roles.some((x) => r.includes(x));
  return (
    <Ctx.Provider
      value={{
        user,
        roles,
        loading,
        has,
        isGeneral: has("admin", "coord_geral", "secretaria"),
        canMeetings: has("admin", "coord_geral", "coord_setorial", "secretaria", "equipe"),
        canFinance: has("admin", "tesouraria"),
        canViewFinance: has("admin", "coord_geral", "coord_setorial", "secretaria", "tesouraria", "equipe"),
        isCongLeader: isCongregationOnly(roles),
        congId: vinc?.congregacao_id ?? null,
        liderId: vinc?.lider_id ?? null,
        refresh: load,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
};
