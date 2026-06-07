export interface CommitRecord {
  hash: string;
  message: string;
  timestamp: string;
}

export interface DeveloperActivity {
  developer: string;
  email: string;
  commits: CommitRecord[];
  diff: string;
}

export interface TokenOptimizationMetrics {
  originalLines: number;
  optimizedLines: number;
  reductionPercent: number;
}

export interface OptimizedDeveloperActivity extends DeveloperActivity {
  optimizedDiff: string;
  tokenMetrics: TokenOptimizationMetrics;
}
