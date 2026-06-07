import { DailyIntelligenceSnapshot, TrendDirection, WeeklyTrend, WeeklyTrendSummary } from "../types/intelligence";

export class WeeklyTrendService {
  calculate(snapshots: DailyIntelligenceSnapshot[], currentDate = new Date()): WeeklyTrendSummary {
    const week = this.weekLabel(currentDate);
    const recent = snapshots.slice(-7);
    const previous = snapshots.slice(-14, -7);

    return {
      quality: this.buildTrend(week, this.average(recent.map((snapshot) => snapshot.teamHealth.averageQualityScore)), this.average(previous.map((snapshot) => snapshot.teamHealth.averageQualityScore)), false),
      security: this.buildTrend(week, this.average(recent.map((snapshot) => snapshot.securityFindingCount)), this.average(previous.map((snapshot) => snapshot.securityFindingCount)), true),
      teamHealth: this.buildTrend(week, this.average(recent.map((snapshot) => snapshot.teamHealth.teamHealthScore)), this.average(previous.map((snapshot) => snapshot.teamHealth.teamHealthScore)), false)
    };
  }

  private buildTrend(week: string, currentAverage: number, previousAverage: number, lowerIsBetter: boolean): WeeklyTrend {
    return {
      week,
      avgScore: currentAverage.toFixed(1),
      trend: this.direction(currentAverage, previousAverage, lowerIsBetter)
    };
  }

  private direction(currentAverage: number, previousAverage: number, lowerIsBetter: boolean): TrendDirection {
    if (previousAverage === 0 || Math.abs(currentAverage - previousAverage) < 0.1) {
      return "FLAT";
    }

    const improved = lowerIsBetter ? currentAverage < previousAverage : currentAverage > previousAverage;
    return improved ? "UP" : "DOWN";
  }

  private average(values: number[]): number {
    if (values.length === 0) {
      return 0;
    }

    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  private weekLabel(date: Date): string {
    const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const day = start.getUTCDay() || 7;
    start.setUTCDate(start.getUTCDate() - day + 1);

    return start.toISOString().slice(0, 10);
  }
}
