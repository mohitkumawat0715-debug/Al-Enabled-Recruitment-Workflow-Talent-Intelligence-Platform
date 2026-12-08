export interface QuickAddResult {
  company: string | null;
  role: string | null;
  location: string | null;
  jobLink: string | null;
  jdText: string | null;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCompanyFromUrlPath(urlStr: string): string | null {
  try {
    const url = new URL(urlStr);
    const host = url.hostname.toLowerCase();
    const segments = url.pathname.split('/').filter(Boolean);

    // Common ATS URLs: boards.greenhouse.io/<company>/jobs/... or jobs.lever.co/<company>/...
    if (
      (host.includes('greenhouse.io') ||
        host.includes('lever.co') ||
        host.includes('ashbyhq.com')) &&
      segments.length >= 1
    ) {
      return toTitleCase(segments[0].replace(/[-_]/g, ' '));
    }

    // Fallback: main domain name (skip generic job boards)
    const genericBoards = [
      'linkedin',
      'indeed',
      'naukri',
      'wellfound',
      'glassdoor',
      'internshala',
      'ycombinator',
    ];
    const parts = host.replace(/^www\./, '').split('.');
    const base = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    if (base && !genericBoards.includes(base)) {
      return toTitleCase(base);
    }
  } catch {
    return null;
  }
  return null;
}

function toTitleCase(str: string): string {
  return str
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function parseTitleForRoleAndCompany(title: string): {
  role: string | null;
  company: string | null;
} {
  const cleaned = decodeHtmlEntities(title)
    .replace(/\s*[-|•]\s*(LinkedIn|Indeed|Glassdoor|Naukri|Careers|Jobs).*$/i, '')
    .trim();

  // Pattern 1: "Software Engineer at Stripe"
  const atMatch = cleaned.match(/^(.+?)\s+at\s+(.+?)$/i);
  if (atMatch) {
    return { role: atMatch[1].trim(), company: atMatch[2].trim() };
  }

  // Pattern 2: "Stripe hiring Full Stack Engineer" (LinkedIn style)
  const hiringMatch = cleaned.match(/^(.+?)\s+hiring\s+(.+?)(?:\s+in\s+.+)?$/i);
  if (hiringMatch) {
    return { company: hiringMatch[1].trim(), role: hiringMatch[2].trim() };
  }

  // Pattern 3: "Full Stack Engineer - Stripe" or "Full Stack Engineer | Stripe"
  const sepParts = cleaned.split(/\s*[-|–—]\s*/).filter(Boolean);
  if (sepParts.length >= 2) {
    return { role: sepParts[0].trim(), company: sepParts[1].trim() };
  }

  return { role: cleaned || null, company: null };
}

export async function parseFromJobUrl(jobUrl: string): Promise<{
  company: string | null;
  role: string | null;
  location: string | null;
}> {
  let company: string | null = extractCompanyFromUrlPath(jobUrl);
  let role: string | null = null;
  let location: string | null = null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(jobUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; JobTrackerBot/1.0; +https://localhost)',
        Accept: 'text/html',
      },
    });
    clearTimeout(timeout);

    if (response.ok) {
      const html = (await response.text()).slice(0, 100_000);

      const ogTitleMatch = html.match(
        /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
      );
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const ogSiteMatch = html.match(
        /<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i,
      );

      const rawTitle = ogTitleMatch?.[1] || titleMatch?.[1];
      if (rawTitle) {
        const parsed = parseTitleForRoleAndCompany(rawTitle);
        if (parsed.role) role = parsed.role;
        if (parsed.company) company = parsed.company;
      }

      if (!company && ogSiteMatch?.[1]) {
        const site = decodeHtmlEntities(ogSiteMatch[1]);
        if (!/linkedin|indeed|glassdoor|naukri/i.test(site)) {
          company = site;
        }
      }

      // Check location hint in LinkedIn-style titles: "... in Bengaluru, India"
      if (rawTitle) {
        const inLoc = rawTitle.match(/\sin\s+([A-Za-z\s,]+?)(?:\s*[-|]|$)/i);
        if (inLoc?.[1]) {
          location = decodeHtmlEntities(inLoc[1]);
        }
      }
    }
  } catch {
    // Graceful fallback: keep URL-derived company if site blocks or times out
  }

  return { company, role, location };
}

export function parseFromJdText(jdText: string): {
  company: string | null;
  role: string | null;
  location: string | null;
} {
  const text = jdText.trim();
  let company: string | null = null;
  let role: string | null = null;
  let location: string | null = null;

  // Explicit labeled lines: "Company: Stripe", "Role: Backend Engineer", "Location: Remote"
  const companyLabel = text.match(/^(?:company|organization|employer)\s*[:\-]\s*(.+)$/im);
  if (companyLabel?.[1]) company = companyLabel[1].trim();

  const roleLabel = text.match(
    /^(?:role|job\s*title|position|title)\s*[:\-]\s*(.+)$/im,
  );
  if (roleLabel?.[1]) role = roleLabel[1].trim();

  const locationLabel = text.match(/^(?:location|work\s*mode|city)\s*[:\-]\s*(.+)$/im);
  if (locationLabel?.[1]) location = locationLabel[1].trim();

  // Fallback heuristics if labels weren't present
  if (!company) {
    const aboutMatch = text.match(
      /(?:about|join|at)\s+([A-Z][A-Za-z0-9&.\- ]{1,35}?)(?:\s+is\s+|\s+we\s+|[.,\n])/,
    );
    if (aboutMatch?.[1]) company = aboutMatch[1].trim();
  }

  if (!role) {
    const hiringMatch = text.match(
      /(?:hiring|looking\s+for)\s+(?:a|an)?\s*([A-Z][A-Za-z0-9/\- ]{2,50}?)(?:\s+to\s+|\s+at\s+|[.,\n])/i,
    );
    if (hiringMatch?.[1]) role = hiringMatch[1].trim();
  }

  if (!location) {
    if (/\bremote\b/i.test(text)) {
      location = 'Remote';
    } else if (/\bhybrid\b/i.test(text)) {
      location = 'Hybrid';
    }
  }

  return { company, role, location };
}
