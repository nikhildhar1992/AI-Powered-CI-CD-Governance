import { PullRequestGovernanceResult } from "../types/pullRequest";

export class PullRequestCommentService {
  constructor(
    private readonly token = process.env.GITHUB_TOKEN,
    private readonly repository = process.env.GITHUB_REPOSITORY,
    private readonly pullRequestNumber = process.env.PR_NUMBER
  ) {}

  async post(result: PullRequestGovernanceResult): Promise<void> {
    if (!this.token || !this.repository || !this.pullRequestNumber) {
      console.log("PR comment skipped because GitHub comment environment variables are not configured.");
      return;
    }

    const response = await fetch(`https://api.github.com/repos/${this.repository}/issues/${this.pullRequestNumber}/comments`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.token}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28"
      },
      body: JSON.stringify({
        body: this.buildBody(result)
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Failed to post PR governance comment with ${response.status}: ${errorBody}`);
    }
  }

  private buildBody(result: PullRequestGovernanceResult): string {
    if (result.preAiSecurityFindings.length > 0) {
      return [
        "## AI Engineering Governance Review",
        "",
        "**Status:** Failed before AI analysis due to high-confidence security findings.",
        "",
        "### Security Findings",
        ...result.preAiSecurityFindings.map((finding) => `- ${finding.type}: ${finding.description}`)
      ].join("\n");
    }

    if (!result.review) {
      return "## AI Engineering Governance Review\n\nNo review was generated.";
    }

    const securityFindings = result.review.securityFindings.length > 0
      ? result.review.securityFindings.map((finding) => `- ${finding}`).join("\n")
      : "None";
    const reviewComments = result.review.reviewComments.length > 0
      ? result.review.reviewComments.map((comment) => `- ${comment}`).join("\n")
      : "None";

    return [
      "## AI Engineering Governance Review",
      "",
      `**Risk Level:** ${result.review.riskLevel}`,
      "",
      "### Summary",
      result.review.summary || "No summary provided.",
      "",
      "### Risk Assessment",
      result.review.riskAssessment || "No risk assessment provided.",
      "",
      "### Review Comments",
      reviewComments,
      "",
      "### Security Findings",
      securityFindings
    ].join("\n");
  }
}
