import {
  and,
  desc,
  eq,
  ilike,
  or,
} from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { buildPublishedPostsCategoryCondition } from "@/lib/content/blog-category-filter.server";
import { escapeIlike } from "@/lib/content/escape-ilike";
import { attachCategoriesToPosts } from "@/lib/content/post-categories.server";
import { calculateReadTime } from "@/lib/content/read-time";
import { SEARCH_API_LIMIT } from "@/lib/content/search-constants";
import type { BlogPostSummary } from "@/lib/content/types";

export async function searchPublishedPosts(
  q: string,
  categorySlug: string,
): Promise<BlogPostSummary[]> {
  const db = getDb();
  const pattern = `%${escapeIlike(q)}%`;

  const textMatch = or(
    ilike(posts.title, pattern),
    ilike(posts.excerpt, pattern),
    ilike(posts.content, pattern),
  )!;

  const categoryCondition = buildPublishedPostsCategoryCondition(
    db,
    categorySlug,
  );

  const conditions = [eq(posts.status, "published"), textMatch];
  if (categoryCondition) {
    conditions.push(categoryCondition);
  }

  const rows = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      content: posts.content,
      date: posts.date,
      publishedAt: posts.publishedAt,
      cover: posts.cover,
    })
    .from(posts)
    .where(and(...conditions))
    .orderBy(desc(posts.publishedAt))
    .limit(SEARCH_API_LIMIT);

  const categoryMap = await attachCategoriesToPosts(
    db,
    rows.map((row) => row.id),
  );

  return rows.map((post) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date,
    publishedAt: post.publishedAt,
    cover: post.cover,
    readTime: calculateReadTime(post.content),
    categories: categoryMap.get(post.id) ?? [],
  }));
}
