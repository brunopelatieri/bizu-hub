import { useCallback, useEffect, useRef, useState } from "react";
import {
  BLOG_INFINITE_RETRY_DELAYS_MS,
  BLOG_INFINITE_SENTINEL_ROOT_MARGIN,
  BLOG_PAGE_SIZE,
} from "@/lib/content/blog-pagination-constants";
import type { BlogPostsPage } from "@/lib/content/types";

export type BlogInfiniteScrollStatus = "idle" | "loading" | "error";

type UseBlogInfiniteScrollOptions = {
  categorySlug: string;
  initialPage: BlogPostsPage;
};

function mergePosts(
  current: BlogPostsPage["posts"],
  incoming: BlogPostsPage["posts"],
) {
  const seen = new Set(current.map((post) => post.slug));
  const merged = [...current];
  for (const post of incoming) {
    if (!seen.has(post.slug)) {
      seen.add(post.slug);
      merged.push(post);
    }
  }
  return merged;
}

async function sleep(ms: number) {
  await new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function useBlogInfiniteScroll({
  categorySlug,
  initialPage,
}: UseBlogInfiniteScrollOptions) {
  const [posts, setPosts] = useState(initialPage.posts);
  const [hasMore, setHasMore] = useState(initialPage.hasMore);
  const [nextCursor, setNextCursor] = useState(initialPage.nextCursor);
  const [status, setStatus] = useState<BlogInfiniteScrollStatus>("idle");

  const inFlightRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const fetchPage = useCallback(
    async (cursor: string) => {
      const params = new URLSearchParams({
        category: categorySlug,
        limit: String(BLOG_PAGE_SIZE),
        cursor,
      });
      const response = await fetch(`/api/blog/posts?${params.toString()}`);
      if (!response.ok) {
        throw new Error("fetch failed");
      }
      return (await response.json()) as BlogPostsPage;
    },
    [categorySlug],
  );

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || inFlightRef.current) return;

    inFlightRef.current = true;
    setStatus("loading");

    const cursorToFetch = nextCursor;
    let lastError: unknown;

    for (
      let attempt = 0;
      attempt <= BLOG_INFINITE_RETRY_DELAYS_MS.length;
      attempt += 1
    ) {
      try {
        const page = await fetchPage(cursorToFetch);
        setPosts((current) => mergePosts(current, page.posts));
        setHasMore(page.hasMore);
        setNextCursor(page.nextCursor);
        setStatus("idle");
        inFlightRef.current = false;
        return;
      } catch (error) {
        lastError = error;
        const delay = BLOG_INFINITE_RETRY_DELAYS_MS[attempt];
        if (delay !== undefined) {
          await sleep(delay);
        }
      }
    }

    void lastError;
    setStatus("error");
    inFlightRef.current = false;
  }, [fetchPage, hasMore, nextCursor]);

  const retry = useCallback(() => {
    if (status !== "error" || !nextCursor) return;
    void loadMore();
  }, [loadMore, nextCursor, status]);

  useEffect(() => {
    setPosts(initialPage.posts);
    setHasMore(initialPage.hasMore);
    setNextCursor(initialPage.nextCursor);
    setStatus("idle");
    inFlightRef.current = false;
  }, [initialPage, categorySlug]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: BLOG_INFINITE_SENTINEL_ROOT_MARGIN },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  return {
    posts,
    hasMore,
    status,
    sentinelRef,
    retry,
    isLoadingMore: status === "loading",
  };
}
