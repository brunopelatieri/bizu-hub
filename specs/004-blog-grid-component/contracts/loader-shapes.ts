/**
 * Contract: loader SSR para seções com BlogCategoryGridSection (spec 004).
 */

import type { BlogPostsApiPost } from "./api-blog-posts";

export type BlogPostsPage = {
  posts: BlogPostsApiPost[];
  nextCursor: string | null;
  hasMore: boolean;
};

/** Loader home — seção blog */
export type HomeBlogSectionLoader = {
  blogSection: {
    categorySlug: "todos" | string;
    initialPage: BlogPostsPage;
  };
};

/** Loader projetos — seção blog */
export type ProjectsBlogSectionLoader = {
  blogSection: {
    categorySlug: "todos" | string;
    initialPage: BlogPostsPage;
  };
};
