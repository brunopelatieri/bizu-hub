import { Link } from "react-router";
import { PostCategoryBadges } from "@/components/blog/post-category-badges";
import type { BlogPostSummary } from "@/lib/content/types";
import { cn } from "@/lib/utils";

type BlogPostCardProps = {
  post: BlogPostSummary;
  variant?: "landing" | "default";
};

export function BlogPostCard({ post, variant = "default" }: BlogPostCardProps) {
  const isLanding = variant === "landing";

  return (
    <Link
      to={`/blog/${post.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden transition-colors duration-200",
        isLanding
          ? "rounded-2xl border border-slate-800/50 bg-slate-950/40 backdrop-blur-md hover:border-brand-blue/40"
          : "rounded-xl border border-border/60 bg-card shadow-sm hover:shadow-md",
      )}
    >
      {post.cover ? (
        <img
          src={post.cover}
          alt={isLanding ? `Capa do post: ${post.title}` : ""}
          className={cn(
            "aspect-[4/5] w-full object-cover",
            isLanding ? "" : "rounded-t-xl",
          )}
        />
      ) : (
        <div
          className={cn(
            "aspect-[4/5] bg-gradient-to-br",
            isLanding
              ? "from-brand-blue/15 via-brand-indigo/10 to-transparent"
              : "rounded-t-xl from-primary/10 via-primary/5 to-transparent",
          )}
        />
      )}
      <div className="flex flex-1 flex-col p-5">
        <div
          className={cn(
            "mb-3 flex flex-wrap items-center gap-2",
            !isLanding && "gap-2",
          )}
        >
          <PostCategoryBadges
            categories={post.categories}
            badgeClassName={
              isLanding
                ? "bg-slate-800 font-mono text-xs text-slate-300"
                : undefined
            }
          />
          <span
            className={cn(
              "shrink-0 text-xs",
              isLanding
                ? "font-mono text-slate-500"
                : "text-muted-foreground",
            )}
          >
            {post.readTime} de leitura
          </span>
        </div>
        <h3
          className={cn(
            "mb-2 flex-1 text-base font-semibold leading-snug transition",
            isLanding
              ? "text-white group-hover:text-brand-blue"
              : "text-foreground group-hover:text-primary",
          )}
        >
          {post.title}
        </h3>
        <p
          className={cn(
            "mb-4 text-base leading-relaxed",
            isLanding ? "text-slate-400" : "text-muted-foreground",
          )}
        >
          {post.excerpt}
        </p>
        <time
          dateTime={post.publishedAt}
          className={cn(
            "text-xs",
            isLanding ? "font-mono text-slate-500" : "text-muted-foreground",
          )}
        >
          {post.date}
        </time>
      </div>
    </Link>
  );
}
