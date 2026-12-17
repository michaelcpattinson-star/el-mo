import { budgetAlert, dailyDigest, dataRetention } from "./ops";
import { checkoutCompleted, subscriptionChanged } from "./billing";
import { fullCheckPaid } from "./full-check";
import { draftApproved, fixDraftsForClient, fixDraftsMonthly } from "./fix-drafts";
import { monthlyDrafts, monthlySend } from "./monthly-report";
import { reportSend } from "./report-send";
import { runExecute } from "./run-execute";
import { weeklySchedule } from "./weekly-schedule";

export const functions = [runExecute, reportSend, weeklySchedule, monthlyDrafts, monthlySend, checkoutCompleted, subscriptionChanged, fullCheckPaid, dailyDigest, budgetAlert, dataRetention, fixDraftsMonthly, fixDraftsForClient, draftApproved];
