/**
 * Service to fetch, cache, and search the official master site database
 * from Google Sheets (Primary: 1p2v9lLTVum1oBA6w8UqvCY8Rqg39bVfHC3Mp5Q6WLwU,
 * Fallback: 1KFQ8WY4NNFAnPuzMYwKnJW9GyvmuPYFfLyk2u8If5AU)
 */

export interface DatabaseSite {
  siteId: string;
  siteName: string;
  meterId?: string;
  siteOwner?: string;
  city?: string;
  subdistrict?: string;
  village?: string;
  cluster?: string;
}

const PRIMARY_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1p2v9lLTVum1oBA6w8UqvCY8Rqg39bVfHC3Mp5Q6WLwU/export?format=csv';

const FALLBACK_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1KFQ8WY4NNFAnPuzMYwKnJW9GyvmuPYFfLyk2u8If5AU/export?format=csv';

const LOCAL_STORAGE_CACHE_KEY = 'depotel_master_site_database_v3';

let inMemorySiteDatabase: DatabaseSite[] | null = null;
let fetchPromise: Promise<DatabaseSite[]> | null = null;

/**
 * Ensures siteName contains ONLY the site name without a duplicated leading Site ID prefix
 * (e.g., "BKS010_JATIBENING" -> "JATIBENING", "JKT781-TanahKoja" -> "TanahKoja")
 */
export function extractPureSiteName(siteId: string, rawSiteName: string): string {
  let cleanName = (rawSiteName || '').trim();
  const cleanId = (siteId || '').trim();
  if (!cleanName) return cleanName;

  if (cleanId) {
    const escapedId = cleanId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const prefixRegex = new RegExp(`^(${escapedId})\\s*[_\\-:\\s]+\\s*`, 'i');
    cleanName = cleanName.replace(prefixRegex, '').trim();
  }

  // Also strip any leading uppercase site code + underscore if present (e.g. "COC143_", "EPE078_")
  cleanName = cleanName.replace(/^[A-Z0-9]{3,10}\s*[_\\-]\s*/i, '').trim();

  return cleanName || rawSiteName.trim();
}

/**
 * Robust CSV line parser supporting quoted fields and embedded commas
 */
function parseCSVLine(text: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function cleanCell(value?: string): string {
  return (value || '').replace(/^"+|"+$/g, '').trim();
}

function parseCSVToSites(csvText: string): DatabaseSite[] {
  if (!csvText || csvText.includes('<!DOCTYPE html>') || csvText.includes('Sign in to your Google Account')) {
    return [];
  }

  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return [];

  // Detect column indices dynamically from header row
  const headerCols = parseCSVLine(lines[0]).map((h) => cleanCell(h).toLowerCase());
  const findCol = (patterns: string[], fallback: number): number => {
    const idx = headerCols.findIndex((h) => patterns.some((p) => h === p || h.includes(p)));
    return idx !== -1 ? idx : fallback;
  };

  const nameIdx = findCol(['nama site', 'site name', 'sitename', 'site_name'], 0);
  const idIdx = findCol(['site id', 'siteid', 'site_id', 'id site'], 1);
  const ownerIdx = findCol(['site owner', 'owner', 'tower provider'], 2);
  const cityIdx = findCol(['city', 'kota', 'kabupaten'], 4);
  const clusterIdx = findCol(['cluster'], 8);
  const subdistrictIdx = findCol(['subdistrict', 'kecamatan'], 9);
  const villageIdx = findCol(['village', 'kelurahan', 'desa'], 10);

  const sites: DatabaseSite[] = [];
  const seenKeys = new Set<string>();

  // Skip header (line 0)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]?.trim();
    if (!line) continue;

    const cols = parseCSVLine(line);
    const rawName = cleanCell(cols[nameIdx]);
    const rawId = cleanCell(cols[idIdx]).toUpperCase();

    if (!rawName && !rawId) continue;

    const siteId = rawId || rawName.toUpperCase();
    const siteName = extractPureSiteName(siteId, rawName || rawId);

    const uniqueKey = `${siteId}___${siteName}`;
    if (seenKeys.has(uniqueKey)) continue;
    seenKeys.add(uniqueKey);

    sites.push({
      siteId,
      siteName,
      siteOwner: cleanCell(cols[ownerIdx]) || undefined,
      city: cleanCell(cols[cityIdx]) || undefined,
      cluster: cleanCell(cols[clusterIdx]) || undefined,
      subdistrict: cleanCell(cols[subdistrictIdx]) || undefined,
      village: cleanCell(cols[villageIdx]) || undefined,
    });
  }

  return sites;
}

/**
 * Loads master site database from LocalStorage cache or fetches from Google Sheet
 */
export async function getMasterSiteDatabase(): Promise<DatabaseSite[]> {
  if (inMemorySiteDatabase && inMemorySiteDatabase.length > 0) {
    return inMemorySiteDatabase;
  }

  // Check LocalStorage cache for instant offline load
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as DatabaseSite[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          inMemorySiteDatabase = parsed;
          refreshSiteDatabaseInBackground();
          return inMemorySiteDatabase;
        }
      }
    } catch {
      // Ignored
    }
  }

  if (fetchPromise) {
    return fetchPromise;
  }

  fetchPromise = (async () => {
    let sites: DatabaseSite[] = [];

    // Attempt primary requested Google Sheet URL
    try {
      const resPrimary = await fetch(PRIMARY_SHEET_URL);
      if (resPrimary.ok) {
        const csvPrimary = await resPrimary.text();
        sites = parseCSVToSites(csvPrimary);
      }
    } catch {
      // Fallback
    }

    // Fallback if primary sheet is restricted or returns empty HTML sign-in page
    if (sites.length === 0) {
      try {
        const resFallback = await fetch(FALLBACK_SHEET_URL);
        if (resFallback.ok) {
          const csvFallback = await resFallback.text();
          sites = parseCSVToSites(csvFallback);
        }
      } catch (err) {
        console.warn('Failed fetching fallback master site DB:', err);
      }
    }

    if (sites.length > 0) {
      inMemorySiteDatabase = sites;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_CACHE_KEY, JSON.stringify(sites));
        } catch {
          // Storage full
        }
      }
    }

    return sites;
  })();

  return fetchPromise;
}

/**
 * Background refresh without blocking initial load
 */
async function refreshSiteDatabaseInBackground(): Promise<void> {
  let sites: DatabaseSite[] = [];

  try {
    const resPrimary = await fetch(PRIMARY_SHEET_URL);
    if (resPrimary.ok) {
      const csvPrimary = await resPrimary.text();
      sites = parseCSVToSites(csvPrimary);
    }
  } catch {
    // Ignored
  }

  if (sites.length === 0) {
    try {
      const resFallback = await fetch(FALLBACK_SHEET_URL);
      if (resFallback.ok) {
        const csvFallback = await resFallback.text();
        sites = parseCSVToSites(csvFallback);
      }
    } catch {
      // Ignored
    }
  }

  if (sites.length > 0) {
    inMemorySiteDatabase = sites;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(LOCAL_STORAGE_CACHE_KEY, JSON.stringify(sites));
      } catch {
        // Ignored
      }
    }
  }
}

/**
 * Fast, complete search helper for Site ID & Site Name autocomplete.
 * Scans the entire master database without premature truncation so every matching site appears.
 */
export function searchMasterSites(database: DatabaseSite[], query: string, limit?: number): DatabaseSite[] {
  const q = (query || '').trim().toLowerCase();
  if (!q) {
    return limit && limit > 0 ? database.slice(0, limit) : database;
  }

  const exactId: DatabaseSite[] = [];
  const prefixId: DatabaseSite[] = [];
  const containsId: DatabaseSite[] = [];
  const prefixName: DatabaseSite[] = [];
  const containsNameOrMeta: DatabaseSite[] = [];

  for (const site of database) {
    const sId = site.siteId.toLowerCase();
    const sName = site.siteName.toLowerCase();
    const sub = (site.subdistrict || '').toLowerCase();
    const vil = (site.village || '').toLowerCase();

    if (sId === q) {
      exactId.push(site);
    } else if (sId.startsWith(q)) {
      prefixId.push(site);
    } else if (sId.includes(q)) {
      containsId.push(site);
    } else if (sName.startsWith(q)) {
      prefixName.push(site);
    } else if (sName.includes(q) || sub.includes(q) || vil.includes(q)) {
      containsNameOrMeta.push(site);
    }
  }

  const combined = [...exactId, ...prefixId, ...containsId, ...prefixName, ...containsNameOrMeta];
  return limit && limit > 0 ? combined.slice(0, limit) : combined;
}

