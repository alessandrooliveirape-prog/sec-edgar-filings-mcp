# SEC EDGAR Filings — usage examples

> Disclosure: I am the creator of this Actor. It is listed on the Apify Store:
> https://apify.com/b2bdataforge/sec-edgar-filings-mcp
> Pay per result: US$ 1.75 per 1,000 filings delivered. A small test run costs cents.

EDGAR is a goldmine and a headache: tickers in one file, filing history in another,
and a viewer built for humans, not pipelines. This Actor returns filings as clean
rows you can load into a spreadsheet, database or agent workflow.

## What you get

Each result row includes the company name, CIK, form type, filing date,
accession number and links back to the official documents on sec.gov.

Covered form types include Form D (private placements — a useful signal that a
company just raised private capital), 10-K, 10-Q, 8-K, S-1, insider filings
(Forms 3/4/5) and 13F.

## Example workflows

1. **Form D watchlist** — run it on a schedule, keep only new Form D filings,
   and you have a daily list of companies that just raised private capital.
2. **Insider activity** — pull Forms 3/4/5 for a ticker watchlist and export
   to CSV for analysis.
3. **Agent/MCP** — call it from Claude, ChatGPT or n8n/Make/Zapier via Apify
   and get structured JSON back instead of parsing EDGAR HTML.

## Output formats

JSON, CSV, Excel and XML exports are available from the Actor run page on Apify.

Try it here: https://apify.com/b2bdataforge/sec-edgar-filings-mcp

Independent tool, not affiliated with the SEC. Data comes from public EDGAR filings.
