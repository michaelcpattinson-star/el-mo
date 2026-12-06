/** Result of one audit check. `null` score means the check could not run. */
export interface CheckOutcome {
  key: string;
  label: string;
  status: "pass" | "warn" | "fail" | "skipped";
  detail: string;
}

export interface ProfileData {
  rating: number | null;
  reviewCount: number | null;
  /** Reviews published in the last 90 days, out of the sample Google returns (max 5). */
  recentReviews: { inLast90Days: number; sampled: number } | null;
  hasHours: boolean;
  photoCount: number;
  primaryType: string | null;
  website: string | null;
}

export interface SiteData {
  reachable: boolean;
  https: boolean;
  title: string | null;
  metaDescription: string | null;
  schemaTypes: string[];
  hasFaqContent: boolean;
  hasFaqSchema: boolean;
  phoneOnPage: boolean;
  wordCount: number;
  error?: string;
}

export interface Fix {
  key: string;
  title: string;
  why: string;
  how: string;
  impact: number;
}

export interface AuditResult {
  checks: CheckOutcome[];
  fixes: Fix[];
}
