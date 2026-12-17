# SEC EDGAR Form D, 10-K, 8-K & Insider Filings Intelligence (MCP Ready)

Extract real-time **US SEC EDGAR filings** — including **Form D** (startup & private fund fundraising), **Form 8-K** (material corporate events), **10-K / 10-Q** (financial reports), **S-1** (IPOs), **Form 4** (executive insider trading), **13F-HR** (hedge fund holdings), and **Schedule 13D** — directly from the official SEC Full-Text Search (EFTS) JSON API.

Fast, keyless, zero-proxy, and **MCP-ready** for VC deal-flow sourcing, B2B sales triggers, financial analysts, compliance teams, and AI research agents.

## Why use this Actor?

- **8 High-Value SEC Form Types**: Track freshly funded startups (`D`), M&A/leadership events (`8-K`), IPOs (`S-1`), insider buying (`4`), and hedge fund moves (`13F-HR`).
- **Full-Text Search + State Filtering**: Search inside filing text (e.g., `artificial intelligence`, `biotech`, `cybersecurity`) or filter by company name and US state.
- **Direct SEC Filing Permalinks**: Every row includes its direct official `sec.gov/Archives/edgar/data/...` link, CIK, accession number, SIC code, and location.
- **Ultra-Fast & Reliable**: Pure HTTP JSON queries with built-in SEC fair-access compliance — zero browser overhead.

## Use Cases

- **VC & B2B Startup Lead Generation**: Pull daily **Form D** filings to spot newly funded startups and private funds before press releases hit TechCrunch.
- **Financial & Quant Research**: Monitor **8-K**, **10-K**, and **13F-HR** filings by keyword or issuer for automated alerting.
- **Insider Trading Signals**: Track **Form 4** filings across specific companies or sectors.
- **AI Agent Tooling (MCP)**: Give autonomous financial and due-diligence agents structured, citation-ready SEC filing metadata.

## Input Parameters

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `formType` | string | `D` | `D`, `8-K`, `10-K`, `10-Q`, `S-1`, `4`, `13F-HR`, or `SC 13D` |
| `searchQuery` | string | `""` | Optional full-text search inside the filing |
| `entityName` | string | `""` | Optional company, fund, or filer name |
| `state` | string | `""` | Optional 2-letter US state code (`CA`, `NY`, `TX`, `DE`, etc.) |
| `dateFrom` | string | 30 days ago | Start filing date (`YYYY-MM-DD`) |
| `dateTo` | string | today | End filing date (`YYYY-MM-DD`) |
| `maxItems` | integer | `50` | Maximum filings to return (`1` to `5000`) |

## Sample Output (Form D Startup Fundraising)

```json
{
  "form": "D",
  "entityName": "EXAMPLE AI LABS INC.",
  "cik": "0002019482",
  "fileDate": "2026-12-16",
  "accessionNumber": "0002019482-26-000001",
  "location": "San Francisco, CA",
  "sicCode": "7372",
  "description": "D (primary_doc.xml)",
  "filingUrl": "https://www.sec.gov/Archives/edgar/data/2019482/000201948226000001/primary_doc.xml",
  "scrapedAt": "2026-12-17T07:05:00.000Z"
}
```

## Pricing & Data Source

Uses **Pay-Per-Event (PPE)** pricing so you only pay for the exact SEC filings delivered. Data is retrieved live from the public US Securities and Exchange Commission EDGAR system (`https://efts.sec.gov`). This Actor is an independent tool and is not affiliated with the US SEC.
