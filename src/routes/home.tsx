import type { MetaFunction } from "react-router";
import { HomePage } from "@/pages/home-page";
import { getPublishedPostsPage } from "@/lib/content/posts.server";
import { siteConfig } from "@/lib/constants/navigation";
import { buildMeta } from "@/lib/seo";
import type { Route } from "./+types/home";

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
    title: siteConfig.title,
    description: siteConfig.description,
    path: "/",
  });

export default function Home({ loaderData }: Route.ComponentProps) {
  return <HomePage blogSection={loaderData.blogSection} />;
}
