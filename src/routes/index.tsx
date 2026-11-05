import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { homeForRoles } from "@/lib/access";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Gestão CREIO — Plataforma de gestão setorial" },
      { name: "description", content: "Gestão de líderes, congregações, reuniões, adolescentes e finanças do CREIO." },
      { property: "og:title", content: "Gestão CREIO" },
      { property: "og:description", content: "Gestão de líderes, congregações, reuniões, adolescentes e finanças do CREIO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: roles, error } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    if (error) throw error;
    throw redirect({ to: homeForRoles((roles ?? []).map((row) => row.role)) });
  },
});
