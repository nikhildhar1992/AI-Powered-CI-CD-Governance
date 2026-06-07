import { DailyIntelligenceSnapshot, DeveloperGrowthMetrics } from "../types/intelligence";

const EMPTY_GROWTH_METRICS: DeveloperGrowthMetrics = {
  mostImprovedDeveloper: "N/A",
  highestQualityScore: {
    developer: "N/A",
    score: 0
  },
  mostActiveContributor: {
    developer: "N/A",
    commits: 0
  }
};

export class DeveloperGrowthService {
  calculateMonthlyInsights(snapshots: DailyIntelligenceSnapshot[], currentDate = new Date()): DeveloperGrowthMetrics {
    const monthPrefix = currentDate.toISOString().slice(0, 7);
    const monthlySnapshots = snapshots.filter((snapshot) => snapshot.date.startsWith(monthPrefix));

    if (monthlySnapshots.length === 0) {
      return EMPTY_GROWTH_METRICS;
    }

    return {
      mostImprovedDeveloper: this.mostImprovedDeveloper(monthlySnapshots),
      highestQualityScore: this.highestQualityScore(monthlySnapshots),
      mostActiveContributor: this.mostActiveContributor(monthlySnapshots)
    };
  }

  private mostImprovedDeveloper(snapshots: DailyIntelligenceSnapshot[]): string {
    const developerScores = new Map<string, number[]>();

    for (const snapshot of snapshots) {
      for (const analysis of snapshot.analyses) {
        const scores = developerScores.get(analysis.developer) ?? [];
        scores.push(analysis.qualityScore);
        developerScores.set(analysis.developer, scores);
      }
    }

    let bestDeveloper = "N/A";
    let bestImprovement = 0;

    for (const [developer, scores] of developerScores) {
      if (scores.length < 2) {
        continue;
      }

      const improvement = scores[scores.length - 1] - scores[0];
      if (improvement > bestImprovement) {
        bestImprovement = improvement;
        bestDeveloper = developer;
      }
    }

    return bestDeveloper;
  }

  private highestQualityScore(snapshots: DailyIntelligenceSnapshot[]): { developer: string; score: number } {
    return snapshots.reduce(
      (highest, snapshot) => {
        for (const analysis of snapshot.analyses) {
          if (analysis.qualityScore > highest.score) {
            highest = {
              developer: analysis.developer,
              score: analysis.qualityScore
            };
          }
        }

        return highest;
      },
      {
        developer: "N/A",
        score: 0
      }
    );
  }

  private mostActiveContributor(snapshots: DailyIntelligenceSnapshot[]): { developer: string; commits: number } {
    const commitCounts = new Map<string, number>();

    for (const snapshot of snapshots) {
      for (const [developer, commits] of Object.entries(snapshot.developerCommitCounts)) {
        commitCounts.set(developer, (commitCounts.get(developer) ?? 0) + commits);
      }
    }

    let topContributor = {
      developer: "N/A",
      commits: 0
    };

    for (const [developer, commits] of commitCounts) {
      if (commits > topContributor.commits) {
        topContributor = {
          developer,
          commits
        };
      }
    }

    return topContributor;
  }
}
