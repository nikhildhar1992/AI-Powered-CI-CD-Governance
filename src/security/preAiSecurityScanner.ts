import { DeveloperActivity } from "../types/activity";
import { PreAiSecurityFinding, PreAiSecurityScanResult } from "../types/security";

interface SecretPattern {
  type: string;
  description: string;
  regex: RegExp;
}

const SECRET_PATTERNS: SecretPattern[] = [
  {
    type: "AWS_ACCESS_KEY_ID",
    description: "Potential AWS access key detected.",
    regex: /\bAKIA[0-9A-Z]{16}\b/
  },
  {
    type: "AWS_SECRET_ACCESS_KEY",
    description: "Potential AWS secret access key assignment detected.",
    regex: /\baws(.{0,20})?(secret|private)?(.{0,20})?(key|token)\b\s*[:=]\s*["'][A-Za-z0-9/+=]{40}["']/i
  },
  {
    type: "JWT_SECRET",
    description: "Potential JWT secret assignment detected.",
    regex: /\b(jwt[_-]?secret|JWT_SECRET)\b\s*[:=]\s*["'][^"']{12,}["']/
  },
  {
    type: "API_KEY",
    description: "Potential hardcoded API key detected.",
    regex: /\b(api[_-]?key|API_KEY|access[_-]?token|ACCESS_TOKEN)\b\s*[:=]\s*["'][A-Za-z0-9_\-.]{20,}["']/
  },
  {
    type: "HARDCODED_PASSWORD",
    description: "Potential hardcoded password detected.",
    regex: /\b(password|passwd|pwd)\b\s*[:=]\s*["'][^"'\s]{8,}["']/i
  }
];

export class PreAiSecurityScanner {
  scanActivities(activities: DeveloperActivity[]): PreAiSecurityScanResult {
    const findings = activities.flatMap((activity) => this.scanText(activity.diff, activity.developer));
    return this.toResult(findings);
  }

  scanDiff(diff: string): PreAiSecurityScanResult {
    return this.toResult(this.scanText(diff));
  }

  private scanText(text: string, developer?: string): PreAiSecurityFinding[] {
    const findings: PreAiSecurityFinding[] = [];

    for (const rawLine of text.split(/\r?\n/)) {
      if (!this.shouldScanLine(rawLine)) {
        continue;
      }

      const line = rawLine.replace(/^[+\- ]/, "");

      for (const pattern of SECRET_PATTERNS) {
        if (pattern.regex.test(line)) {
          findings.push({
            type: pattern.type,
            severity: "CRITICAL",
            description: pattern.description,
            developer,
            line: this.redactLine(line)
          });
        }
      }
    }

    return findings;
  }

  private shouldScanLine(line: string): boolean {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("diff --git") || trimmed.startsWith("index ")) {
      return false;
    }

    return trimmed.startsWith("+") || trimmed.startsWith("-") || trimmed.includes("=") || trimmed.includes(":");
  }

  private redactLine(line: string): string {
    return line
      .replace(/(["'])[A-Za-z0-9_\-./+=]{8,}(["'])/g, "$1[REDACTED]$2")
      .slice(0, 240);
  }

  private toResult(findings: PreAiSecurityFinding[]): PreAiSecurityScanResult {
    return {
      passed: findings.length === 0,
      findings
    };
  }
}
