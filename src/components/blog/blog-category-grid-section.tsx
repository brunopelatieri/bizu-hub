import { Link } from "react-router";
import { BlogCategoryGrid } from "@/components/blog/blog-category-grid";
import { Button } from "@/components/ui/button";
import { useBlogInfiniteScroll } from "@/lib/blog/use-blog-infinite-scroll";
import { EMPTY_CATEGORY_MESSAGE } from "@/lib/content/category-constants";
import {
  BLOG_INFINITE_ERROR_MESSAGE,
  BLOG_INFINITE_LOADING_MESSAGE,
  BLOG_INFINITE_RETRY_LABEL,
} from "@/lib/content/blog-pagination-constants";
import type { BlogCategoryGridSectionProps } from "@/lib/content/types";
import { cn } from "@/lib/utils";

export function BlogCategoryGridSection({
  categorySlug,
  initialPage,
  eyebrow,
  title,
  viewAllHref,
  viewAllLabel = "Ver todos os posts →",
  variant = "default",
}: BlogCategoryGridSectionProps) {
  const { posts, hasMore, status, sentinelRef, retry, isLoadingMore } =
    useBlogInfiniteScroll({ categorySlug, initialPage });

  const isLanding = variant === "landing";

  return (
    <section
      className={cn(
        "border-b border-slate-800/50 py-24",
        isLanding ? "bg-slate-900" : "bg-background",
      )}
    >
      <div className="mx-auto max-w-5xl px-6">
        {(eyebrow || title || viewAllHref) && (
          <div className="mb-14 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
            {(eyebrow || title) && (
              <div>
                {eyebrow ? (
                  <p
                    className={cn(
                      "mb-3 font-mono text-sm uppercase tracking-widest",
                      isLanding ? "text-brand-teal" : "text-muted-foreground",
                    )}
                  >
                    {eyebrow}
                  </p>
                ) : null}
                {title ? (
                  <h2
                    className={cn(
                      "text-3xl font-bold tracking-tight md:text-4xl",
                      isLanding ? "text-white" : "text-foreground",
                    )}
                  >
                    {title}
                  </h2>
                ) : null}
              </div>
            )}
            {viewAllHref ? (
              <Link
                to={viewAllHref}
                className={cn(
                  "shrink-0 font-mono text-sm font-medium transition hover:opacity-80",
                  isLanding ? "text-brand-blue" : "text-primary",
                )}
              >
                {viewAllLabel}
              </Link>
            ) : null}
          </div>
        )}

        {posts.length === 0 ? (
          <p
            role="status"
            className={cn(
              "py-12 text-center",
              isLanding ? "text-slate-400" : "text-muted-foreground",
            )}
          >
            {EMPTY_CATEGORY_MESSAGE}
          </p>
        ) : (
          <>
            <BlogCategoryGrid posts={posts} variant={variant} />
            {hasMore ? (
              <div ref={sentinelRef} className="h-px w-full" aria-hidden />
            ) : null}
            {isLoadingMore ? (
              <p
                role="status"
                className={cn(
                  "pt-8 text-center text-sm",
                  isLanding ? "text-slate-400" : "text-muted-foreground",
                )}
              >
                {BLOG_INFINITE_LOADING_MESSAGE}
              </p>
            ) : null}
            {status === "error" ? (
              <div
                role="alert"
                className="flex flex-col items-center gap-3 pt-8 text-center"
              >
                <p
                  className={cn(
                    "text-sm",
                    isLanding ? "text-slate-400" : "text-destructive",
                  )}
                >
                  {BLOG_INFINITE_ERROR_MESSAGE}
                </p>
                <Button type="button" variant="outline" onClick={retry}>
                  {BLOG_INFINITE_RETRY_LABEL}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
