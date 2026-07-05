/**
 * Contract checklist (spec 004): mirror
 * specs/004-blog-grid-component/contracts/api-blog-posts.ts
 * Validate via npm run typecheck + quickstart.md curl (GET /api/blog/posts).
 */
import { z } from "zod";
import { ALL_FILTER_SLUG } from "@/lib/content/category-constants";

export const blogPostsQuerySchema = z.object({
  category: z.string().min(1).default(ALL_FILTER_SLUG),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(12).default(6),
});

export type BlogPostsQuery = z.infer<typeof blogPostsQuerySchema>;
