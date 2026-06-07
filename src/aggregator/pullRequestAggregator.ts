import { execFileSync } from "node:child_process";
import { PullRequestChangeSet } from "../types/pullRequest";

export class PullRequestAggregator {
  collect(): PullRequestChangeSet {
    const baseSha = process.env.PR_BASE_SHA;
    const headSha = process.env.PR_HEAD_SHA || "HEAD";
    const range = baseSha ? `${baseSha}...${headSha}` : "HEAD~1...HEAD";

    return {
      title: process.env.PR_TITLE || "Pull Request",
      author: process.env.PR_AUTHOR || "unknown",
      changedFiles: this.git(["diff", "--name-only", range]).trim().split("\n").filter(Boolean),
      diff: this.git(["diff", "--no-ext-diff", "--unified=80", range]).trim()
    };
  }

  private git(args: string[]): string {
    return execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: 100 * 1024 * 1024
    });
  }
}
