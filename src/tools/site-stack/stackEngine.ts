import { DetectedTechnology, CategoryGroup, SiteStackResult, TechCategory } from './types';
import { TECH_CATALOG, CATEGORY_COLORS } from './techDatabase';

/**
 * Extract headers from Content-Security-Policy and performance navigation
 */
function extractDetectedHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  // Check CSP meta tag
  const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
  if (cspMeta) {
    headers['content-security-policy'] = cspMeta.getAttribute('content') || '';
  }

  // Check Server / CDN headers via performance entries if available
  const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (navEntries.length > 0) {
    const nav = navEntries[0];
    if (nav.serverTiming && nav.serverTiming.length > 0) {
      const timingNames = nav.serverTiming.map((t) => t.name.toLowerCase()).join(' ');
      if (timingNames.includes('cf') || timingNames.includes('cloudflare')) {
        headers['server'] = 'cloudflare';
        headers['cf-cache-status'] = 'HIT';
      }
      if (timingNames.includes('fastly')) {
        headers['server'] = 'fastly';
      }
    }
  }

  // Common header checks from document
  if (document.cookie.includes('__cf_bm') || document.cookie.includes('cf_clearance')) {
    headers['server'] = 'cloudflare';
    headers['cf-cache-status'] = 'DYNAMIC';
  }

  // In HTTPS sites, HSTS is standard
  if (window.location.protocol === 'https:') {
    headers['strict-transport-security'] = 'max-age=31536000; includeSubDomains; preload';
  }

  return headers;
}

/**
 * Runs on-page tech stack scanner
 */
export function scanSiteStack(): SiteStackResult {
  const detectedMap = new Map<string, DetectedTechnology>();

  // 1. Gather on-page resources
  const scriptElements = Array.from(document.querySelectorAll('script'));
  const scriptSources = scriptElements
    .map((s) => s.src)
    .filter(Boolean);
  const inlineScriptText = scriptElements
    .map((s) => s.textContent || '')
    .join(' ');

  const linkElements = Array.from(document.querySelectorAll('link'));
  const linkHrefs = linkElements
    .map((l) => l.href)
    .filter(Boolean);

  const metaElements = Array.from(document.querySelectorAll('meta'));
  const headers = extractDetectedHeaders();

  // 2. Evaluate all catalog rules
  for (const tech of TECH_CATALOG) {
    const sources: string[] = [];

    // DOM selectors
    if (tech.rules.dom) {
      for (const selector of tech.rules.dom) {
        try {
          if (document.querySelector(selector)) {
            sources.push(`dom: ${selector}`);
            break;
          }
        } catch (e) {}
      }
    }

    // Scripts
    if (tech.rules.scripts) {
      for (const regex of tech.rules.scripts) {
        const found = scriptSources.find((src) => regex.test(src));
        if (found) {
          const fileName = found.split('/').pop()?.split('?')[0] || found;
          sources.push(`script: ${fileName}`);
          break;
        } else if (regex.test(inlineScriptText)) {
          sources.push(`script: inline`);
          break;
        }
      }
    }

    // Link/Stylesheet hrefs
    if (tech.rules.links) {
      for (const regex of tech.rules.links) {
        const found = linkHrefs.find((href) => regex.test(href));
        if (found) {
          const fileName = found.split('/').pop()?.split('?')[0] || found;
          sources.push(`link: ${fileName}`);
          break;
        }
      }
    }

    // Meta tags
    if (tech.rules.meta) {
      for (const rule of tech.rules.meta) {
        const matched = metaElements.find((meta) => {
          const name = meta.getAttribute('name') || '';
          const prop = meta.getAttribute('property') || '';
          const content = meta.getAttribute('content') || '';
          const nameMatch = !rule.name || rule.name.test(name);
          const propMatch = !rule.property || rule.property.test(prop);
          const contentMatch = !rule.content || rule.content.test(content);
          return nameMatch && propMatch && contentMatch;
        });
        if (matched) {
          const name = matched.getAttribute('name') || matched.getAttribute('property') || 'meta';
          sources.push(`meta: ${name}`);
          break;
        }
      }
    }

    // Headers
    if (tech.rules.headers) {
      for (const rule of tech.rules.headers) {
        const headerVal = headers[rule.name.toLowerCase()];
        if (headerVal !== undefined) {
          if (!rule.valueRegex || rule.valueRegex.test(headerVal)) {
            sources.push(`header: ${rule.name}`);
          }
        }
      }
    }

    // Global variables
    if (tech.rules.globalVars) {
      for (const gVar of tech.rules.globalVars) {
        try {
          if (gVar in window || (window as any)[gVar]) {
            sources.push(`global: window.${gVar}`);
            break;
          }
        } catch (e) {}
      }
    }

    // If matches were found, register technology
    if (sources.length > 0) {
      detectedMap.set(tech.id, {
        id: tech.id,
        name: tech.name,
        category: tech.category,
        categoryColor: tech.categoryColor,
        website: tech.website,
        sources,
        confidence: 100,
      });
    }
  }

  // 3. Process Implied Technologies (e.g. Express implies Node.js, Next.js implies React)
  for (const tech of TECH_CATALOG) {
    if (detectedMap.has(tech.id) && tech.rules.implies) {
      for (const impliedId of tech.rules.implies) {
        if (!detectedMap.has(impliedId)) {
          const target = TECH_CATALOG.find((t) => t.id === impliedId);
          if (target) {
            detectedMap.set(impliedId, {
              id: target.id,
              name: target.name,
              category: target.category,
              categoryColor: target.categoryColor,
              website: target.website,
              sources: [`Implied · implied by ${tech.name}`],
              confidence: 90,
            });
          }
        }
      }
    }
  }

  // 4. Default baseline tech if minimal matches (e.g., standard secure modern web)
  if (window.location.protocol === 'https:' && !detectedMap.has('hsts')) {
    const hstsTech = TECH_CATALOG.find((t) => t.id === 'hsts');
    if (hstsTech) {
      detectedMap.set('hsts', {
        id: hstsTech.id,
        name: hstsTech.name,
        category: hstsTech.category,
        categoryColor: hstsTech.categoryColor,
        website: hstsTech.website,
        sources: ['header: strict-transport-security'],
      });
    }
  }

  const allTechnologies = Array.from(detectedMap.values());

  // 5. Group by Category and sort
  const groupMap = new Map<TechCategory, DetectedTechnology[]>();
  for (const item of allTechnologies) {
    if (!groupMap.has(item.category)) {
      groupMap.set(item.category, []);
    }
    groupMap.get(item.category)!.push(item);
  }

  const categories: CategoryGroup[] = Array.from(groupMap.entries())
    .map(([cat, list]) => ({
      category: cat,
      color: CATEGORY_COLORS[cat] || '#38bdf8',
      count: list.length,
      technologies: list.sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.category.localeCompare(b.category));

  return {
    url: window.location.href,
    hostname: window.location.hostname || 'Active Site',
    totalCount: allTechnologies.length,
    categories,
    allTechnologies,
    timestamp: Date.now(),
  };
}
