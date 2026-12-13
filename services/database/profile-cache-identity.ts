/** Identify the data sources shared by account and season profile caches. */
export function getProfileCacheIdentity() {
  return [
    "directory-postgresql-v1",
    "finance-postgresql-v1",
    "matches-postgresql-v1",
    process.env.SUPABASE_URL ?? "postgresql-database",
  ];
}
