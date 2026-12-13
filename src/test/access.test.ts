import { describe, expect, it } from "vitest";
import { activityPayload, canManageActivity, congregationMenuAllows, homeForRoles } from "@/lib/access";

describe("ambientes atribuídos pela administração", () => {
  it("menu do líder de congregação não inclui acessos setoriais", () => {
    for (const path of ["/dashboard", "/lideres", "/congregacoes", "/financeiro", "/relatorios", "/usuarios"]) {
      expect(congregationMenuAllows(path)).toBe(false);
    }
  });
  it("mantém o painel Minha congregação e os módulos locais do líder (incluindo Organograma visual)", () => {
    for (const path of ["/minha-congregacao", "/reunioes", "/adolescentes", "/organograma", "/calendario"]) {
      expect(congregationMenuAllows(path)).toBe(true);
    }
  });
  it("líder abre diretamente o painel da congregação", () => {
    expect(homeForRoles(["lider_cong"])).toBe("/minha-congregacao");
  });
  it("administrador abre o setor", () => {
    expect(homeForRoles(["admin"])).toBe("/dashboard");
  });
  it("preserva o acesso limitado existente", () => {
    expect(homeForRoles(["colaborador"])).toBe("/lideres");
  });
  it("atividade do líder é fixada à própria igreja mesmo com outro valor informado", () => {
    expect(activityPayload({ titulo: "Ensaio", congregacao_id: "outra" }, true, "estrela")).toEqual({ titulo: "Ensaio", congregacao_id: "estrela" });
  });
  it("líder sem igreja vinculada não cadastra atividades", () => {
    expect(() => activityPayload({}, true, null)).toThrow("Congregação não vinculada");
  });
  it("líder administra apenas atividades locais, nunca as gerais nem as de outra igreja", () => {
    expect(canManageActivity(false, true, "estrela", "estrela")).toBe(true);
    expect(canManageActivity(false, true, "estrela", "outra")).toBe(false);
    expect(canManageActivity(false, true, "estrela", null)).toBe(false);
  });
  it("admin administra atividades de qualquer igreja e do setor", () => {
    expect(canManageActivity(true, false, null, "outra")).toBe(true);
    expect(canManageActivity(true, false, null, null)).toBe(true);
  });
});