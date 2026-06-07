import { GeminiAnalysisResult } from "../types/analysis";
import { TeamHealthScore } from "../types/intelligence";

const NOTION_ENDPOINT = "https://api.notion.com/v1/pages";
const NOTION_VERSION = "2022-06-28";

export interface NotionDailyPageInput {
  date: string;
  teamHealth: TeamHealthScore;
  analyses: GeminiAnalysisResult[];
}

export class NotionService {
  constructor(
    private readonly apiKey = process.env.NOTION_API_KEY,
    private readonly databaseId = process.env.NOTION_DATABASE_ID,
    private readonly titleProperty = process.env.NOTION_TITLE_PROPERTY || "Name"
  ) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.databaseId);
  }

  async createDailyPage(input: NotionDailyPageInput): Promise<void> {
    if (!this.isConfigured()) {
      console.log("Notion integration skipped because NOTION_API_KEY or NOTION_DATABASE_ID is not configured.");
      return;
    }

    const response = await fetch(NOTION_ENDPOINT, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey ?? ""}`,
        "Content-Type": "application/json",
        "Notion-Version": NOTION_VERSION
      },
      body: JSON.stringify({
        parent: {
          database_id: this.databaseId
        },
        properties: {
          [this.titleProperty]: {
            title: [
              {
                text: {
                  content: `Engineering Intelligence - ${input.date}`
                }
              }
            ]
          }
        },
        children: this.buildBlocks(input)
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Notion daily page creation failed with ${response.status}: ${errorBody}`);
    }
  }

  private buildBlocks(input: NotionDailyPageInput): unknown[] {
    return [
      this.heading("Team Health Score"),
      this.paragraph(`Score: ${input.teamHealth.teamHealthScore}/100`),
      this.paragraph(`Average Quality Score: ${input.teamHealth.averageQualityScore}`),
      this.paragraph(`Active Developers: ${input.teamHealth.activeDevelopers}`),
      this.paragraph(`Security Findings: ${input.teamHealth.securityFindingCount}`),
      this.paragraph(`Technical Debt Warnings: ${input.teamHealth.technicalDebtWarningCount}`),
      this.heading("Developer Summaries"),
      ...input.analyses.flatMap((analysis) => this.developerBlocks(analysis))
    ];
  }

  private developerBlocks(analysis: GeminiAnalysisResult): unknown[] {
    return [
      this.subheading(analysis.developer),
      this.paragraph(`Summary: ${analysis.summary || "No summary provided."}`),
      this.paragraph(`Mentorship Tip: ${analysis.mentorshipTip || "No mentorship tip provided."}`),
      this.paragraph(`Security Findings: ${analysis.securityFindings.length > 0 ? analysis.securityFindings.join("; ") : "None"}`),
      this.paragraph(`Technical Debt: ${analysis.technicalDebtWarnings.length > 0 ? analysis.technicalDebtWarnings.join("; ") : "None"}`)
    ];
  }

  private heading(content: string): unknown {
    return this.textBlock("heading_2", content);
  }

  private subheading(content: string): unknown {
    return this.textBlock("heading_3", content);
  }

  private paragraph(content: string): unknown {
    return this.textBlock("paragraph", content.slice(0, 1900));
  }

  private textBlock(type: "heading_2" | "heading_3" | "paragraph", content: string): unknown {
    return {
      object: "block",
      type,
      [type]: {
        rich_text: [
          {
            type: "text",
            text: {
              content
            }
          }
        ]
      }
    };
  }
}
