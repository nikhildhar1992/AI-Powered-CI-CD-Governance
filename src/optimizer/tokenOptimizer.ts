import {
  DeveloperActivity,
  OptimizedDeveloperActivity,
  TokenOptimizationMetrics
} from "../types/activity";

const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml"
]);

const IGNORED_DIRECTORIES = [
  "dist/",
  "build/",
  "node_modules/"
];

export class TokenOptimizer {
  optimize(activity: DeveloperActivity): OptimizedDeveloperActivity {
    const filteredDiff = this.removeIgnoredDiffBlocks(activity.diff);
    const originalLines = this.countLines(filteredDiff);
    const optimizedDiff = this.normalizeDiff(filteredDiff);
    const optimizedLines = this.countLines(optimizedDiff);

    return {
      ...activity,
      optimizedDiff,
      tokenMetrics: this.calculateMetrics(originalLines, optimizedLines)
    };
  }

  private removeIgnoredDiffBlocks(diff: string): string {
    const output: string[] = [];
    let currentBlock: string[] = [];
    let currentBlockIgnored = false;

    const flushCurrentBlock = (): void => {
      if (currentBlock.length > 0 && !currentBlockIgnored) {
        output.push(...currentBlock);
      }

      currentBlock = [];
      currentBlockIgnored = false;
    };

    for (const line of diff.split(/\r?\n/)) {
      if (line.startsWith("diff --git ")) {
        flushCurrentBlock();
        currentBlock = [line];
        currentBlockIgnored = this.shouldIgnoreDiffHeader(line);
        continue;
      }

      if (line.startsWith("Commit:")) {
        flushCurrentBlock();
        output.push(line);
        continue;
      }

      if (currentBlock.length > 0) {
        currentBlock.push(line);
      } else {
        output.push(line);
      }
    }

    flushCurrentBlock();

    return output.join("\n").trim();
  }

  private shouldIgnoreDiffBlock(block: string): boolean {
    const firstLine = block.split(/\r?\n/, 1)[0] ?? "";
    return this.shouldIgnoreDiffHeader(firstLine);
  }

  private shouldIgnoreDiffHeader(firstLine: string): boolean {
    const match = firstLine.match(/^diff --git a\/(.+) b\/(.+)$/);

    if (!match) {
      return false;
    }

    const paths = [match[1], match[2]];
    return paths.some((path) => this.isIgnoredPath(path));
  }

  private isIgnoredPath(path: string): boolean {
    const normalized = path.replace(/^["']|["']$/g, "");
    const fileName = normalized.split("/").pop() ?? normalized;

    if (IGNORED_FILES.has(fileName)) {
      return true;
    }

    return IGNORED_DIRECTORIES.some((directory) => {
      return normalized === directory.slice(0, -1) || normalized.includes(`/${directory}`) || normalized.startsWith(directory);
    });
  }

  private normalizeDiff(diff: string): string {
    const lines: string[] = [];
    let insideBlockComment = false;

    for (const rawLine of diff.split(/\r?\n/)) {
      const withoutComments = this.removeComments(rawLine, insideBlockComment);
      insideBlockComment = withoutComments.insideBlockComment;

      if (withoutComments.line === null) {
        continue;
      }

      const normalized = withoutComments.line.trim().replace(/[ \t]+/g, " ");

      if (normalized) {
        lines.push(normalized);
      }
    }

    return lines.join("\n");
  }

  private removeComments(line: string, insideBlockComment: boolean): { line: string | null; insideBlockComment: boolean } {
    if (this.isDiffMetadata(line)) {
      return { line, insideBlockComment };
    }

    let current = line;
    let inBlock = insideBlockComment;

    if (inBlock) {
      const blockEnd = current.indexOf("*/");
      if (blockEnd === -1) {
        return { line: null, insideBlockComment: true };
      }

      current = current.slice(blockEnd + 2);
      inBlock = false;
    }

    while (current.includes("/*")) {
      const blockStart = current.indexOf("/*");
      const blockEnd = current.indexOf("*/", blockStart + 2);

      if (blockEnd === -1) {
        current = current.slice(0, blockStart);
        inBlock = true;
        break;
      }

      current = `${current.slice(0, blockStart)}${current.slice(blockEnd + 2)}`;
    }

    const contentOnly = current.replace(/^[+\- ]/, "").trim();

    if (!contentOnly || contentOnly.startsWith("//") || contentOnly.startsWith("#") || contentOnly.startsWith("*")) {
      return { line: null, insideBlockComment: inBlock };
    }

    current = current
      .replace(/\s+\/\/.*$/, "")
      .replace(/\s+#.*$/, "");

    return { line: current, insideBlockComment: inBlock };
  }

  private isDiffMetadata(line: string): boolean {
    return /^(diff --git|index |--- |\+\+\+ |@@ |Commit:|Author:|Message:)/.test(line.trim());
  }

  private countLines(value: string): number {
    if (!value.trim()) {
      return 0;
    }

    return value.split(/\r?\n/).length;
  }

  private calculateMetrics(originalLines: number, optimizedLines: number): TokenOptimizationMetrics {
    if (originalLines === 0) {
      return {
        originalLines,
        optimizedLines,
        reductionPercent: 0
      };
    }

    const reductionPercent = ((originalLines - optimizedLines) / originalLines) * 100;

    return {
      originalLines,
      optimizedLines,
      reductionPercent: Number(reductionPercent.toFixed(2))
    };
  }
}
