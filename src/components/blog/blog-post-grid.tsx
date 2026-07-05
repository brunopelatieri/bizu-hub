import { BlogPostCard } from "@/components/blog/blog-post-card";
import { EMPTY_CATEGORY_MESSAGE } from "@/lib/content/category-constants";
import {
  SEARCH_EMPTY_MESSAGE,
  SEARCH_ERROR_MESSAGE,
} from "@/lib/content/search-constants";
import type { BlogPostSummary } from "@/lib/content/types";
import type { BlogSearchStatus } from "@/lib/blog/use-blog-search";

type BlogPostGridProps = {
  posts: BlogPostSummary[];
  status: BlogSearchStatus;
  isSearchActive: boolean;
};

export function BlogPostGrid({
  posts,
  status,
  isSearchActive,
}: BlogPostGridProps) {
  if (status === "loading") {
    return (
      <p role="status" className="py-12 text-center text-muted-foreground">
        Buscando…
      </p>
    );
  }

  if (status === "error") {
    return (
      <p role="alert" className="py-12 text-center text-destructive">
        {SEARCH_ERROR_MESSAGE}
      </p>
    );
  }

  if (posts.length === 0) {
    return (
      <p role="status" className="py-12 text-center text-muted-foreground">
        {isSearchActive ? SEARCH_EMPTY_MESSAGE : EMPTY_CATEGORY_MESSAGE}
      </p>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {posts.map((post) => (
        <BlogPostCard key={post.slug} post={post} variant="default" />
      ))}
    </div>
  );
}
