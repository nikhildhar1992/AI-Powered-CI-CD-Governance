import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GeminiAnalysisResult } from "../types/analysis";
import { OptimizedDeveloperActivity } from "../types/activity";
import { DailyIntelligenceSnapshot, TeamHealthScore } from "../types/intelligence";

export interface DashboardSnapshotInput {
  date: string;
  teamHealth: TeamHealthScore;
  analyses: GeminiAnalysisResult[];
  activities: OptimizedDeveloperActivity[];
}

export class DashboardDataService {
  constructor(private readonly dataDirectory = "dashboard-data") {}

  saveDailySnapshot(input: DashboardSnapshotInput): DailyIntelligenceSnapshot {
    const snapshot: DailyIntelligenceSnapshot = {
      date: input.date,
      teamHealth: input.teamHealth,
      analyses: input.analyses,
      developerCommitCounts: this.buildDeveloperCommitCounts(input.activities),
      securityFindingCount: input.teamHealth.securityFindingCount,
      technicalDebtWarningCount: input.teamHealth.technicalDebtWarningCount
    };

    mkdirSync(this.dataDirectory, { recursive: true });
    writeFileSync(this.snapshotPath(input.date), `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
    writeFileSync(join(this.dataDirectory, "latest.json"), `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");

    return snapshot;
  }

  loadSnapshots(): DailyIntelligenceSnapshot[] {
    if (!existsSync(this.dataDirectory)) {
      return [];
    }

    return readdirSync(this.dataDirectory)
      .filter((fileName) => /^\d{4}-\d{2}-\d{2}\.json$/.test(fileName))
      .map((fileName) => this.readSnapshot(join(this.dataDirectory, fileName)))
      .filter((snapshot): snapshot is DailyIntelligenceSnapshot => snapshot !== null)
      .sort((left, right) => left.date.localeCompare(right.date));
  }

  private snapshotPath(date: string): string {
    return join(this.dataDirectory, `${date}.json`);
  }

  private buildDeveloperCommitCounts(activities: OptimizedDeveloperActivity[]): Record<string, number> {
    return activities.reduce<Record<string, number>>((counts, activity) => {
      counts[activity.developer] = activity.commits.length;
      return counts;
    }, {});
  }

  private readSnapshot(path: string): DailyIntelligenceSnapshot | null {
    try {
      return JSON.parse(readFileSync(path, "utf8")) as DailyIntelligenceSnapshot;
    } catch {
      return null;
    }
  }
}
