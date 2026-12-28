import { container } from "tsyringe";
import type { IFacultyRepository } from "../../modules/faculty/repository/faculty.repository.interface.js";

/** A draft that nobody has updated for this long is deleted, which frees its phone and email. */
export const DRAFT_KEEP_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Removes drafts not updated in the last DRAFT_KEEP_DAYS days. Logs how many were removed. */
export async function removeStaleDrafts(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - DRAFT_KEEP_DAYS * DAY_MS);
  const repo = container.resolve<IFacultyRepository>("IFacultyRepository");
  const removed = await repo.deleteStaleDrafts(cutoff);
  if (removed > 0) {
    console.log(`[Drafts] removed ${removed} draft(s) not updated for ${DRAFT_KEEP_DAYS} days`);
  }
  return removed;
}

/**
 * Daily cleanup, started once when the server starts. It runs right away, then every 24 hours.
 * The timer does not keep the process alive. If the server is down at the scheduled time,
 * the next start runs it.
 */
export function startStaleDraftCleanup(): void {
  const run = () =>
    removeStaleDrafts().catch((error) => console.log("[Drafts] cleanup failed:", error));

  void run();
  setInterval(run, DAY_MS).unref();
}
