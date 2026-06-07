import { OptimizedDeveloperActivity } from "../types/activity";
import { PullRequestChangeSet } from "../types/pullRequest";

export function buildDeveloperAnalysisPrompt(activity: OptimizedDeveloperActivity): string {
  const commitMessages = activity.commits
    .map((commit) => `- ${commit.message} (${commit.hash.slice(0, 12)})`)
    .join("\n");

  return [
    "You are an engineering governance reviewer. Analyze one developer's code changes from the last 24 hours.",
    "Return JSON only. Do not include markdown, prose, comments, or code fences.",
    "Use this exact JSON shape:",
    '{"developer":"","summary":"","qualityScore":0,"riskLevel":"LOW","securityFindings":[],"mentorshipTip":"","technicalDebtWarnings":[]}',
    "Rules:",
    "- qualityScore must be an integer from 0 to 100.",
    "- riskLevel must be LOW, MEDIUM, or HIGH.",
    "- securityFindings must be an array of short strings. Use [] when no security issues are found.",
    "- technicalDebtWarnings must be an array of short strings. Use [] when no maintainability concerns are found.",
    "",
    `Developer: ${activity.developer}`,
    `Email: ${activity.email}`,
    "Commit messages:",
    commitMessages || "- No commit messages available.",
    "",
    "Optimized daily diff:",
    activity.optimizedDiff || "No diff content available after optimization."
  ].join("\n");
}

export function buildPullRequestReviewPrompt(changeSet: PullRequestChangeSet): string {
  return [
    "You are an AI pull request reviewer for engineering governance.",
    "Analyze the changed files and diff. Return JSON only without markdown, prose, comments, or code fences.",
    "Use this exact JSON shape:",
    '{"summary":"","riskLevel":"LOW","riskAssessment":"","reviewComments":[],"securityFindings":[]}',
    "Rules:",
    "- riskLevel must be LOW, MEDIUM, or HIGH.",
    "- reviewComments must be an array of actionable review notes.",
    "- securityFindings must be an array of short strings. Use [] when no security issues are found.",
    "",
    `Pull Request Title: ${changeSet.title}`,
    `Author: ${changeSet.author}`,
    "Changed files:",
    changeSet.changedFiles.length > 0 ? changeSet.changedFiles.map((file) => `- ${file}`).join("\n") : "- No files detected.",
    "",
    "Diff:",
    changeSet.diff || "No diff content available."
  ].join("\n");
}
