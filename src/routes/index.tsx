import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Gestão CREIO — Plataforma de gestão setorial" },
      { name: "description", content: "Gestão de líderes, congregações, reuniões, adolescentes e finanças do CREIO." },
      { property: "og:title", content: "Gestão CREIO" },
      { property: "og:description", content: "Gestão de líderes, congregações, reuniões, adolescentes e finanças do CREIO." },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/dashboard" : "/auth" });
  },
});
