import type { Role } from "./auth";

/** The administration-assigned roles determine the environment. */
export function isCongregationOnly(roles: readonly Role[]) {
  return roles.length > 0 && roles.every((role) => role === "lider_cong");
}

export function congregationMenuAllows(path: string) {
  return !["/dashboard", "/lideres", "/congregacoes", "/organograma", "/financeiro", "/relatorios", "/usuarios"].includes(path);
}

export function homeForRoles(roles: readonly Role[]): "/minha-congregacao" | "/lideres" | "/dashboard" {
  if (isCongregationOnly(roles)) return "/minha-congregacao";
  if (roles.length > 0 && roles.every((role) => role === "colaborador")) return "/lideres";
  return "/dashboard";
}

export function activityPayload(values: Record<string, unknown>, congregationOnly: boolean, congregationId: string | null) {
  if (!congregationOnly) return values;
  if (!congregationId) throw new Error("Congregação não vinculada");
  return { ...values, congregacao_id: congregationId };
}

export function canManageActivity(isGeneral: boolean, congregationOnly: boolean, congregationId: string | null, activityCongregationId: string | null) {
  return isGeneral || (congregationOnly && !!congregationId && activityCongregationId === congregationId);
}