import { and, eq, exists, notExists } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { categories, postCategories, posts } from "@/db/schema";
import {
  ALL_FILTER_SLUG,
  UNCATEGORIZED_FILTER_SLUG,
} from "@/lib/content/category-constants";

export function buildPublishedPostsCategoryCondition(
  db: PostgresJsDatabase<typeof schema>,
  categorySlug: string,
) {
  if (categorySlug === ALL_FILTER_SLUG) {
    return undefined;
  }

  if (categorySlug === UNCATEGORIZED_FILTER_SLUG) {
    return notExists(
      db
        .select({ id: postCategories.postId })
        .from(postCategories)
        .where(eq(postCategories.postId, posts.id)),
    );
  }

  return exists(
    db
      .select({ id: postCategories.postId })
      .from(postCategories)
      .innerJoin(categories, eq(postCategories.categoryId, categories.id))
      .where(
        and(
          eq(postCategories.postId, posts.id),
          eq(categories.slug, categorySlug),
        ),
      ),
  );
}
