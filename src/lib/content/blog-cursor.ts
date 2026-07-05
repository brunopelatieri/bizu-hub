export type BlogPostsCursor = {
  publishedAt: string;
  id: string;
};

export function encodeBlogPostsCursor(cursor: BlogPostsCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeBlogPostsCursor(
  encoded: string,
): BlogPostsCursor | null {
  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as BlogPostsCursor;
    if (
      typeof parsed.publishedAt !== "string" ||
      typeof parsed.id !== "string"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
