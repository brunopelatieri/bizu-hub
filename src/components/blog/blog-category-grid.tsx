import { BlogPostCard } from "@/components/blog/blog-post-card";
import type { BlogPostSummary } from "@/lib/content/types";

type BlogCategoryGridProps = {
  posts: BlogPostSummary[];
  variant?: "landing" | "default";
};

export function BlogCategoryGrid({
  posts,
  variant = "default",
}: BlogCategoryGridProps) {
  return (
    <div className="grid grid-cols-2 gap-6 lg:grid-cols-3">
      {posts.map((post) => (
        <BlogPostCard key={post.slug} post={post} variant={variant} />
      ))}
    </div>
  );
}
