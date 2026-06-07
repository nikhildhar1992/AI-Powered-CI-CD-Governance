import { execFileSync } from "node:child_process";
import { DeveloperActivity, CommitRecord } from "../types/activity";

const FIELD_SEPARATOR = "\x1f";
const DEFAULT_LOOKBACK_HOURS = 24;

interface RawCommit {
  hash: string;
  developer: string;
  email: string;
  timestamp: string;
  message: string;
}

export class CommitAggregator {
  constructor(private readonly lookbackHours = DEFAULT_LOOKBACK_HOURS) {}

  collect(): DeveloperActivity[] {
    const commits = this.readRecentCommits();
    const grouped = new Map<string, DeveloperActivity>();

    for (const commit of commits) {
      const key = `${commit.email.toLowerCase()}::${commit.developer}`;
      const commitRecord: CommitRecord = {
        hash: commit.hash,
        message: commit.message,
        timestamp: commit.timestamp
      };
      const existing = grouped.get(key);
      const diff = this.readCommitDiff(commit.hash);
      const diffWithContext = [
        `Commit: ${commit.hash}`,
        `Author: ${commit.developer} <${commit.email}>`,
        `Message: ${commit.message}`,
        diff
      ].join("\n");

      if (existing) {
        existing.commits.push(commitRecord);
        existing.diff = `${existing.diff}\n\n${diffWithContext}`;
      } else {
        grouped.set(key, {
          developer: commit.developer,
          email: commit.email,
          commits: [commitRecord],
          diff: diffWithContext
        });
      }
    }

    return Array.from(grouped.values());
  }

  private readRecentCommits(): RawCommit[] {
    const since = `${this.lookbackHours} hours ago`;
    const output = this.git([
      "log",
      `--since=${since}`,
      "--format=%H%x1f%an%x1f%ae%x1f%ad%x1f%s",
      "--date=iso-strict"
    ]).trim();

    if (!output) {
      return [];
    }

    return output
      .split("\n")
      .map((line) => line.split(FIELD_SEPARATOR))
      .filter((fields) => fields.length >= 5)
      .map(([hash, developer, email, timestamp, ...messageParts]) => ({
        hash,
        developer,
        email,
        timestamp,
        message: messageParts.join(FIELD_SEPARATOR)
      }));
  }

  private readCommitDiff(hash: string): string {
    return this.git([
      "show",
      "--format=",
      "--no-ext-diff",
      "--unified=80",
      hash
    ]).trim();
  }

  private git(args: string[]): string {
    return execFileSync("git", args, {
      encoding: "utf8",
      maxBuffer: 100 * 1024 * 1024
    });
  }
}
