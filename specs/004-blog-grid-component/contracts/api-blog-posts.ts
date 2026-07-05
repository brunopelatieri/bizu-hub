/**
 * Contract: GET /api/blog/posts (spec 004)
 * Paginação de posts publicados por categoria para scroll infinito.
 *
 * Validar com: npm run typecheck + quickstart.md
 */

import { z } from "zod";

export const blogPostsQuerySchema = z.object({
  category: z.string().min(1).default("todos"),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(12).default(6),
});

export type BlogPostsQuery = z.infer<typeof blogPostsQuerySchema>;

export type BlogPostsApiPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  publishedAt: string;
  cover: string | null;
  readTime: string;
  categories: {
    slug: string;
    name: string;
    position: number;
  }[];
};

export type BlogPostsApiResponse = {
  posts: BlogPostsApiPost[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type BlogPostsApiError = {
  error: string;
};

/** HTTP status codes */
export declare const BLOG_POSTS_OK: 200;
export declare const BLOG_POSTS_BAD_REQUEST: 400;
export declare const BLOG_POSTS_SERVER_ERROR: 500;
