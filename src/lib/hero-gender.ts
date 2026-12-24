export const HERO_SELECT =
  "id, user_id, first_name, last_name, race, gender, class_name, spec, faction, level, item_level, realm, render_url, avatar_url, is_primary, last_synced_at, created_at";

export const HERO_SELECT_WITHOUT_GENDER =
  "id, user_id, first_name, last_name, race, class_name, spec, faction, level, item_level, realm, render_url, avatar_url, is_primary, last_synced_at, created_at";

/** True when PostgREST or Postgres reports that heroes.gender is not available yet. */
export function isMissingGenderColumn(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  const message = error.message ?? "";
  const mentionsGender = /gender/i.test(message);
  if (!mentionsGender) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /does not exist|schema cache/i.test(message)
  );
}
