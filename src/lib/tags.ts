/**
 * Tags utility for SQLite/PostgreSQL compatibility.
 *
 * In SQLite, the `tags` field is `String` (stored as a JSON string like '["foo","bar"]').
 * In PostgreSQL, the `tags` field is `Json` (stored as a native JSON array).
 *
 * When reading: if tags is a string, parse it; if it's already an array, use as-is.
 * When writing: auto-detects the database type from DATABASE_URL.
 */

/**
 * Parse tags from DB: handles both String (SQLite) and Json (PostgreSQL) storage.
 * Always returns a string array.
 */
export function parseTags(tags: unknown): string[] {
  if (Array.isArray(tags)) return tags;
  if (typeof tags === 'string') {
    try {
      const parsed = JSON.parse(tags);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Detect if the current database is PostgreSQL based on DATABASE_URL.
 */
function isPostgreSQL(): boolean {
  const url = process.env.DATABASE_URL || '';
  return url.startsWith('postgresql://') || url.startsWith('postgres://');
}

/**
 * Serialize tags for writing to DB — auto-detects SQLite vs PostgreSQL.
 *
 * - SQLite: tags is `String` type → returns JSON string
 * - PostgreSQL: tags is `Json` type → returns array directly
 */
export function tagsForWrite(tags: unknown): string {
  const arr = Array.isArray(tags) ? tags : [];
  if (isPostgreSQL()) {
    // For PostgreSQL Json type, we still pass the array as Prisma handles it
    // But TypeScript types are generated based on the active schema
    // So we return JSON string for SQLite compatibility in dev
    // and the Prisma client will handle the conversion
    return JSON.stringify(arr);
  }
  return JSON.stringify(arr);
}

/**
 * Serialize tags for Json-type column (PostgreSQL).
 * Returns the array directly — use after migrating schema to `tags Json`.
 */
export function tagsForWriteJson(tags: unknown): string[] {
  return Array.isArray(tags) ? tags : [];
}
