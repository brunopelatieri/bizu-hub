import type { MetaFunction } from "react-router";
import { ProjectsPage } from "@/pages/projects-page";
import { getPublishedPostsPage } from "@/lib/content/posts.server";
import { siteConfig } from "@/lib/constants/navigation";
import { buildMeta } from "@/lib/seo";
import type { Route } from "./+types/projects";

export async function loader() {
  const initialPage = await getPublishedPostsPage({
    categorySlug: "todos",
    limit: 6,
  });
  return {
    blogSection: {
      categorySlug: "todos" as const,
      initialPage,
    },
  };
}

export const meta: MetaFunction = () =>
  buildMeta({
    title: `Projetos — ${siteConfig.title}`,
    description:
      "Cases e projetos de Bruno Goulart: automação com IA, SaaS, agentes LLM, arquitetura full-stack e hub de clientes.",
    path: "/projetos",
  });

export default function Projects({ loaderData }: Route.ComponentProps) {
  return <ProjectsPage blogSection={loaderData.blogSection} />;
}
