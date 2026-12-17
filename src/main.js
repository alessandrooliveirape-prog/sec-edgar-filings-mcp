import { Actor, log } from 'apify';

const EFTS_URL = 'https://efts.sec.gov/LATEST/search-index';
const USER_AGENT = 'b2bdataforge-sec-edgar-mcp/0.1 (contact@b2bdataforge.com)';

function cleanText(value, maxLen = 0) {
    if (value === null || value === undefined) return '';
    const cleaned = String(value).replace(/\s+/g, ' ').trim();
    if (maxLen > 0 && cleaned.length > maxLen) {
        return `${cleaned.slice(0, maxLen - 1).trim()}…`;
    }
    return cleaned;
}

function isoDateDaysAgo(days) {
    const d = new Date(Date.now() - days * 86400 * 1000);
    return d.toISOString().slice(0, 10);
}

function isValidIsoDate(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(cleanText(s));
}

function firstArrayItem(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return '';
    return cleanText(arr[0]);
}

function buildFilingUrl(cikRaw, adshRaw, hitId) {
    const cikNum = String(Number(cikRaw || 0));
    const adsh = cleanText(adshRaw);
    const adshCompact = adsh.replace(/-/g, '');
    if (!cikNum || cikNum === '0' || !adshCompact) {
        return 'https://www.sec.gov/edgar/search/';
    }
    const idParts = cleanText(hitId).split(':');
    const filename = idParts.length > 1 ? cleanText(idParts[1]) : '';
    if (filename) {
        return `https://www.sec.gov/Archives/edgar/data/${cikNum}/${adshCompact}/${encodeURIComponent(filename)}`;
    }
    return `https://www.sec.gov/Archives/edgar/data/${cikNum}/${adshCompact}/${adsh}-index.htm`;
}

async function fetchJsonWithRetry(url, maxRetries = 3) {
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    'User-Agent': USER_AGENT,
                },
            });

            if (response.status === 429 || response.status >= 500) {
                const waitMs = 1200 * attempt * attempt;
                log.warning(`SEC EFTS returned HTTP ${response.status}. Retrying in ${waitMs}ms (${attempt}/${maxRetries}).`);
                await new Promise((r) => setTimeout(r, waitMs));
                continue;
            }

            if (!response.ok) {
                const text = await response.text().catch(() => '');
                throw new Error(`SEC EFTS HTTP ${response.status}: ${text.slice(0, 400)}`);
            }

            return await response.json();
        } catch (err) {
            lastError = err;
            if (attempt < maxRetries) {
                const waitMs = 1000 * attempt;
                log.warning(`Request error (${attempt}/${maxRetries}): ${err.message}. Retrying in ${waitMs}ms.`);
                await new Promise((r) => setTimeout(r, waitMs));
            }
        }
    }
    throw lastError || new Error('Failed to fetch from SEC EDGAR EFTS after retries.');
}

await Actor.init();

const startedAt = Date.now();
const input = (await Actor.getInput()) || {};

const formType = cleanText(input.formType) || 'D';
const searchQuery = cleanText(input.searchQuery);
const entityName = cleanText(input.entityName);
const stateCode = cleanText(input.state).toUpperCase();
const maxItems = Math.min(Math.max(Number(input.maxItems) || 50, 1), 5000);

const endDate = isValidIsoDate(input.dateTo) ? cleanText(input.dateTo) : isoDateDaysAgo(0);
const startDate = isValidIsoDate(input.dateFrom) ? cleanText(input.dateFrom) : isoDateDaysAgo(30);

log.info('Starting SEC EDGAR filings extraction.', {
    formType,
    maxItems,
    startDate,
    endDate,
    searchQuery: searchQuery || null,
    entityName: entityName || null,
    stateCode: stateCode || null,
});

let from = 0;
let totalSaved = 0;
let totalAvailable = 0;
let requestsMade = 0;
const seenKeys = new Set();

while (totalSaved < maxItems && from <= 9900) {
    const params = new URLSearchParams();
    params.set('forms', formType);
    params.set('dateRange', 'custom');
    params.set('startdt', startDate);
    params.set('enddt', endDate);
    params.set('sort', 'desc');
    params.set('from', String(from));

    if (searchQuery) {
        params.set('q', searchQuery);
    }
    if (entityName) {
        params.set('entityName', entityName);
    }
    if (/^[A-Z]{2}$/.test(stateCode)) {
        params.set('locationCodes', stateCode);
        params.set('locationType', 'located');
    }

    const requestUrl = `${EFTS_URL}?${params.toString()}`;
    requestsMade += 1;

    const data = await fetchJsonWithRetry(requestUrl);
    const hits = Array.isArray(data?.hits?.hits) ? data.hits.hits : [];
    totalAvailable = Number(data?.hits?.total?.value) || totalAvailable;

    if (hits.length === 0) {
        break;
    }

    const batch = [];
    for (const hit of hits) {
        if (totalSaved + batch.length >= maxItems) break;

        const src = hit._source || {};
        const adsh = cleanText(src.adsh);
        const cik = firstArrayItem(src.ciks);
        const dedupKey = adsh || cleanText(hit._id);
        if (!dedupKey || seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);

        const rawDisplayName = firstArrayItem(src.display_names);
        const cleanEntity = rawDisplayName.replace(/\s*\(CIK\s*\d+\)\s*$/i, '').trim() || 'Unknown Entity';
        const bizLocation = firstArrayItem(src.biz_locations);
        const bizState = firstArrayItem(src.biz_states);
        const incState = firstArrayItem(src.inc_states);
        const sicCode = firstArrayItem(src.sics) || 'N/A';
        const form = cleanText(src.form) || firstArrayItem(src.root_forms) || formType;
        const fileDate = cleanText(src.file_date) || startDate;
        const idParts = cleanText(hit._id).split(':');
        const filename = idParts.length > 1 ? cleanText(idParts[1]) : '';
        const description = cleanText(src.file_description) || (filename ? `${form} (${filename})` : `SEC Form ${form}`);

        batch.push({
            form,
            entityName: cleanEntity,
            cik: cik || 'N/A',
            fileDate,
            periodEnding: cleanText(src.period_ending) || null,
            accessionNumber: adsh || 'N/A',
            location: bizLocation || bizState || incState || 'United States',
            businessState: bizState || null,
            incorporationState: incState || null,
            sicCode,
            description,
            filingUrl: buildFilingUrl(cik, adsh, hit._id),
            allEntities: Array.isArray(src.display_names) ? src.display_names : [],
            scrapedAt: new Date().toISOString(),
        });
    }

    if (batch.length > 0) {
        await Actor.pushData(batch);
        totalSaved += batch.length;
    }

    from += hits.length;
    if (from >= totalAvailable || hits.length < 10) {
        break;
    }

    // Respect SEC fair-access rate limit (<10 req/s)
    await new Promise((r) => setTimeout(r, 200));
}

const metrics = {
    formType,
    itemsSaved: totalSaved,
    totalMatchingInSec: totalAvailable,
    requestsMade,
    durationMs: Date.now() - startedAt,
    dateWindow: { startDate, endDate },
    filtersApplied: {
        searchQuery: searchQuery || null,
        entityName: entityName || null,
        state: stateCode || null,
    },
};

await Actor.setValue('RUN_METRICS', metrics);
log.info('SEC EDGAR extraction completed.', metrics);

await Actor.exit();
