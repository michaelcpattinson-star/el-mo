/** Which drafted monthly reports the automatic send should go out with: still drafts, not held. */
export function reportsToAutoSend(rows: { id: string; status: string; hold: boolean }[]): string[] {
  return rows.filter((r) => r.status === "draft" && !r.hold).map((r) => r.id);
}
