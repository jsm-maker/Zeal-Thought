const STORAGE_KEY = "cv_participant_hash";

/**
 * Generates or retrieves a per-browser participant identifier.
 * Never tied to email/name — satisfies the "no PII" requirement in the
 * responses/ratings tables while still letting a participant's rating
 * page remember who they are across the session.
 */
export function getOrCreateParticipantHash(): string {
  if (typeof window === "undefined") {
    return crypto.randomUUID();
  }

  const existing = window.localStorage.getItem(STORAGE_KEY);
  if (existing) return existing;

  const hash = crypto.randomUUID();
  window.localStorage.setItem(STORAGE_KEY, hash);
  return hash;
}
