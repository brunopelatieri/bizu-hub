import { and, asc, desc, eq, lt, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  postAttachments,
  postImages,
  postMedia,
  posts,
} from "@/db/schema";
import { buildPublishedPostsCategoryCondition } from "./blog-category-filter.server";
import {
  decodeBlogPostsCursor,
  encodeBlogPostsCursor,
} from "./blog-cursor";
import { BLOG_PAGE_SIZE } from "./blog-pagination-constants";
import { attachCategoriesToPosts } from "./post-categories.server";
import { calculateReadTime } from "./read-time";
import type {
  BlogPostSummary,
  BlogPostsPage,
  BlogPostsPageParams,
  PostWithRelations,
} from "./types";

export async function getAllPosts(): Promise<PostWithRelations[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(posts)
    .where(eq(posts.status, "published"))
    .orderBy(desc(posts.publishedAt));

  const categoryMap = await attachCategoriesToPosts(
    db,
    rows.map((post) => post.id),
  );

  return rows.map((post) => ({
    ...post,
    categories: categoryMap.get(post.id) ?? [],
    images: [],
    media: [],
    attachments: [],
    readTime: calculateReadTime(post.content),
  }));
}

function toBlogPostSummary(
  post: {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    content: string;
    date: string;
    publishedAt: string;
    cover: string | null;
  },
  categories: PostWithRelations["categories"],
): BlogPostSummary {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date,
    publishedAt: post.publishedAt,
    cover: post.cover,
    readTime: calculateReadTime(post.content),
    categories,
  };
}

export async function getPublishedPostsPage(
  params: BlogPostsPageParams,
): Promise<BlogPostsPage> {
  const db = getDb();
  const limit = params.limit ?? BLOG_PAGE_SIZE;
  const decodedCursor = params.cursor
    ? decodeBlogPostsCursor(params.cursor)
    : null;

  const conditions = [eq(posts.status, "published")];

  const categoryCondition = buildPublishedPostsCategoryCondition(
    db,
    params.categorySlug,
  );
  if (categoryCondition) {
    conditions.push(categoryCondition);
  }

  if (decodedCursor) {
    conditions.push(
      or(
        lt(posts.publishedAt, decodedCursor.publishedAt),
        and(
          eq(posts.publishedAt, decodedCursor.publishedAt),
          lt(posts.id, decodedCursor.id),
        ),
      )!,
    );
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
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;

  const categoryMap = await attachCategoriesToPosts(
    db,
    pageRows.map((row) => row.id),
  );

  const summaries = pageRows.map((post) =>
    toBlogPostSummary(post, categoryMap.get(post.id) ?? []),
  );

  const lastRow = pageRows.at(-1);

  return {
    posts: summaries,
    hasMore,
    nextCursor:
      hasMore && lastRow
        ? encodeBlogPostsCursor({
            publishedAt: lastRow.publishedAt,
            id: lastRow.id,
          })
        : null,
  };
}

export async function getPostBySlug(
  slug: string,
): Promise<PostWithRelations | undefined> {
  const db = getDb();

  const postRows = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, slug))
    .limit(1);

  const post = postRows[0];
  if (!post || post.status !== "published") return undefined;

  const [images, media, attachments, categoryMap] = await Promise.all([
    db
      .select()
      .from(postImages)
      .where(eq(postImages.postId, post.id))
      .orderBy(asc(postImages.position)),
    db
      .select()
      .from(postMedia)
      .where(eq(postMedia.postId, post.id))
      .orderBy(asc(postMedia.position)),
    db
      .select()
      .from(postAttachments)
      .where(eq(postAttachments.postId, post.id))
      .orderBy(asc(postAttachments.position)),
    attachCategoriesToPosts(db, [post.id]),
  ]);

  return {
    ...post,
    categories: categoryMap.get(post.id) ?? [],
    images,
    media,
    attachments,
    readTime: calculateReadTime(post.content),
  };
}
