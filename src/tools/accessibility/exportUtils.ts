import { A11yAuditResult } from './types';

/**
 * Generate comprehensive Markdown report
 */
export function generateMarkdownReport(result: A11yAuditResult): string {
  const dateStr = new Date(result.timestamp).toLocaleString();
  const standardLabel =
    result.standard === 'wcag22-aaa'
      ? 'WCAG 2.2 AAA'
      : result.standard === 'wcag22-aa'
      ? 'WCAG 2.2 AA'
      : 'WCAG 2.1 AA';

  const lines = [
    `# Accessibility Audit Report — Auzaar Pro`,
    '',
    `**URL:** ${result.pageUrl}`,
    `**Page Title:** ${result.pageTitle}`,
    `**Scan Date:** ${dateStr}`,
    `**Standard:** ${standardLabel}`,
    `**Score:** ${result.score}/100`,
    '',
    `## Summary`,
    '',
    `| Metric | Count |`,
    `| :--- | :--- |`,
    `| **Errors** | ${result.errorsCount} |`,
    `| **Warnings** | ${result.warningsCount} |`,
    `| **Info** | ${result.infoCount} |`,
    `| **Total Findings** | ${result.issues.length} |`,
    `| **Rules Evaluated** | ${result.rulesEvaluatedCount} |`,
    '',
    `## Findings & Recommendations`,
    '',
  ];

  if (result.issues.length === 0) {
    lines.push('🎉 **No accessibility issues detected by automated testing!**');
    lines.push('');
    lines.push('> *Note: Automated testing covers approximately 30-50% of WCAG success criteria. Manual keyboard navigation, screen reader walkthroughs, and cognitive testing are still strongly recommended.*');
    return lines.join('\n');
  }

  for (let idx = 0; idx < result.issues.length; idx++) {
    const issue = result.issues[idx];
    const num = idx + 1;
    const severityBadge =
      issue.severity === 'error'
        ? '🔴 ERROR'
        : issue.severity === 'warning'
        ? '🟡 WARNING'
        : '🔵 INFO';

    lines.push(`### ${num}. [${severityBadge}] ${issue.title}`);
    lines.push('');
    lines.push(`- **Category:** ${issue.category.toUpperCase()}`);
    if (issue.wcagCriterion) {
      lines.push(`- **WCAG Criterion:** [${issue.wcagCriterion.id} ${issue.wcagCriterion.title} (Level ${issue.wcagCriterion.level})](${issue.wcagCriterion.url})`);
    }
    if (issue.selector) {
      lines.push(`- **Selector:** \`${issue.selector}\``);
    }
    lines.push(`- **Details:** ${issue.details}`);

    if (issue.contrastData) {
      lines.push(
        `- **Contrast:** Measured **${issue.contrastData.contrastRatio}:1** (Requires **${issue.contrastData.requiredRatio}:1**) | Foreground: \`${issue.contrastData.fgColorHex}\` | Background: \`${issue.contrastData.bgColorHex}\``
      );
      if (issue.contrastData.suggestedFgHex) {
        lines.push(`- **Recommended Accessible Color:** \`${issue.contrastData.suggestedFgHex}\``);
      }
    }

    if (issue.fixSuggestion) {
      lines.push('');
      lines.push(`**How to fix:** ${issue.fixSuggestion.summary}`);
      if (issue.fixSuggestion.beforeCode && issue.fixSuggestion.afterCode) {
        lines.push('');
        lines.push('```html');
        lines.push('/* Before */');
        lines.push(issue.fixSuggestion.beforeCode);
        lines.push('');
        lines.push('/* After */');
        lines.push(issue.fixSuggestion.afterCode);
        lines.push('```');
      }
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('## Disclaimer');
  lines.push('');
  lines.push('Automated accessibility scanning identifies common programmatic barriers but cannot guarantee complete legal compliance or substitute for manual testing with screen readers (NVDA, VoiceOver, JAWS) and keyboard-only evaluation.');

  return lines.join('\n');
}

/**
 * Generate clean JSON export string
 */
export function generateJsonReport(result: A11yAuditResult): string {
  const exportPayload = {
    generator: 'Auzaar Pro Chrome Extension — Accessibility Audit',
    version: '1.0.0',
    timestamp: new Date(result.timestamp).toISOString(),
    page: {
      url: result.pageUrl,
      title: result.pageTitle,
    },
    audit: {
      standard: result.standard,
      score: result.score,
      summary: {
        errors: result.errorsCount,
        warnings: result.warningsCount,
        info: result.infoCount,
        totalIssues: result.issues.length,
      },
      categoryCounts: result.categoryCounts,
      scoreBreakdown: result.scoreBreakdown,
    },
    issues: result.issues.map((i) => ({
      id: i.id,
      ruleId: i.ruleId,
      category: i.category,
      severity: i.severity,
      title: i.title,
      details: i.details,
      selector: i.selector,
      badge: i.badge,
      wcagCriterion: i.wcagCriterion
        ? {
            id: i.wcagCriterion.id,
            title: i.wcagCriterion.title,
            level: i.wcagCriterion.level,
            url: i.wcagCriterion.url,
          }
        : undefined,
      contrast: i.contrastData,
      fixSuggestion: i.fixSuggestion,
    })),
  };

  return JSON.stringify(exportPayload, null, 2);
}

/**
 * Generate self-contained, downloadable HTML Report
 */
export function generateHtmlReport(result: A11yAuditResult): string {
  const dateStr = new Date(result.timestamp).toLocaleString();
  const standardLabel =
    result.standard === 'wcag22-aaa'
      ? 'WCAG 2.2 AAA'
      : result.standard === 'wcag22-aa'
      ? 'WCAG 2.2 AA'
      : 'WCAG 2.1 AA';

  const scoreColor =
    result.score >= 90 ? '#84cc16' : result.score >= 70 ? '#facc15' : '#ef4444';

  const issuesHtml = result.issues
    .map((issue, idx) => {
      const sevColor =
        issue.severity === 'error'
          ? '#ef4444'
          : issue.severity === 'warning'
          ? '#f59e0b'
          : '#3b82f6';
      const sevBg =
        issue.severity === 'error'
          ? 'rgba(239, 68, 68, 0.12)'
          : issue.severity === 'warning'
          ? 'rgba(245, 158, 11, 0.12)'
          : 'rgba(59, 130, 246, 0.12)';

      return `
      <div class="issue-card">
        <div class="issue-header">
          <div class="issue-badge" style="background: ${sevBg}; color: ${sevColor}; border: 1px solid ${sevColor}40">
            ${issue.severity.toUpperCase()}
          </div>
          <h3 class="issue-title">${idx + 1}. ${escapeHtml(issue.title)}</h3>
          ${
            issue.wcagCriterion
              ? `<a class="wcag-tag" href="${issue.wcagCriterion.url}" target="_blank">WCAG ${issue.wcagCriterion.id} (${issue.wcagCriterion.level})</a>`
              : ''
          }
        </div>
        <div class="issue-details">${escapeHtml(issue.details)}</div>
        ${
          issue.selector
            ? `<div class="issue-selector"><code>${escapeHtml(issue.selector)}</code></div>`
            : ''
        }
        ${
          issue.contrastData
            ? `
          <div class="contrast-box">
            <span>Measured: <strong>${issue.contrastData.contrastRatio}:1</strong> (Need ${issue.contrastData.requiredRatio}:1)</span>
            <div class="swatches">
              <span class="swatch" style="background: ${issue.contrastData.fgColorHex}"></span> FG ${issue.contrastData.fgColorHex}
              <span class="swatch" style="background: ${issue.contrastData.bgColorHex}"></span> BG ${issue.contrastData.bgColorHex}
              ${
                issue.contrastData.suggestedFgHex
                  ? `&rarr; Suggested: <span class="swatch" style="background: ${issue.contrastData.suggestedFgHex}"></span> <strong>${issue.contrastData.suggestedFgHex}</strong>`
                  : ''
              }
            </div>
          </div>
          `
            : ''
        }
        ${
          issue.fixSuggestion
            ? `
          <div class="fix-box">
            <strong>Recommended Fix:</strong> ${escapeHtml(issue.fixSuggestion.summary)}
            ${
              issue.fixSuggestion.beforeCode && issue.fixSuggestion.afterCode
                ? `
              <div class="code-compare">
                <div>
                  <div class="code-label">Before</div>
                  <pre><code>${escapeHtml(issue.fixSuggestion.beforeCode)}</code></pre>
                </div>
                <div>
                  <div class="code-label">After (Fixed)</div>
                  <pre class="code-after"><code>${escapeHtml(issue.fixSuggestion.afterCode)}</code></pre>
                </div>
              </div>
              `
                : ''
            }
          </div>
          `
            : ''
        }
      </div>
    `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Accessibility Report — ${escapeHtml(result.pageTitle)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 40px 20px; line-height: 1.6; }
    .container { max-width: 900px; margin: 0 auto; background: #1e293b; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1); padding: 32px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
    h1 { margin-top: 0; font-size: 26px; }
    .meta-bar { display: flex; flex-wrap: wrap; gap: 20px; font-size: 13px; color: #94a3b8; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 16px; margin-bottom: 24px; }
    .score-banner { display: flex; align-items: center; justify-content: space-between; background: #0f172a; border-radius: 12px; padding: 20px 24px; margin-bottom: 32px; border: 1px solid rgba(255,255,255,0.08); }
    .score-circle { font-size: 44px; font-weight: 800; color: ${scoreColor}; font-family: monospace; }
    .summary-grid { display: flex; gap: 16px; }
    .summary-card { background: #1e293b; border: 1px solid rgba(255,255,255,0.08); padding: 8px 16px; border-radius: 8px; text-align: center; }
    .summary-card .num { font-size: 20px; font-weight: 700; }
    .issue-card { background: #0f172a; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 18px; margin-bottom: 16px; }
    .issue-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
    .issue-badge { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 4px; }
    .issue-title { margin: 0; font-size: 16px; font-weight: 600; flex: 1; }
    .wcag-tag { font-size: 11.5px; background: rgba(56,189,248,0.15); color: #38bdf8; text-decoration: none; padding: 2px 8px; border-radius: 4px; border: 1px solid rgba(56,189,248,0.3); }
    .issue-details { font-size: 13.5px; color: #cbd5e1; margin-bottom: 10px; }
    .issue-selector code { background: #1e293b; color: #a5b4fc; padding: 3px 6px; border-radius: 4px; font-size: 12px; font-family: monospace; }
    .contrast-box { background: #1e293b; padding: 10px 14px; border-radius: 8px; margin-top: 10px; font-size: 13px; }
    .swatches { display: flex; align-items: center; gap: 8px; margin-top: 6px; font-family: monospace; }
    .swatch { display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(255,255,255,0.3); vertical-align: middle; }
    .fix-box { background: rgba(132, 204, 22, 0.08); border: 1px solid rgba(132, 204, 22, 0.25); border-radius: 8px; padding: 12px 14px; margin-top: 12px; font-size: 13px; color: #d9f99d; }
    .code-compare { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
    .code-label { font-size: 11px; color: #94a3b8; margin-bottom: 4px; }
    pre { background: #020617; padding: 8px 12px; border-radius: 6px; overflow-x: auto; margin: 0; font-size: 12px; }
    pre.code-after { border-left: 3px solid #84cc16; }
    .disclaimer { margin-top: 32px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Accessibility Audit Report</h1>
    <div class="meta-bar">
      <div><strong>Page:</strong> ${escapeHtml(result.pageTitle)}</div>
      <div><strong>Standard:</strong> ${standardLabel}</div>
      <div><strong>Date:</strong> ${dateStr}</div>
      <div><strong>URL:</strong> <a href="${escapeHtml(result.pageUrl)}" target="_blank" style="color: #38bdf8">${escapeHtml(result.pageUrl)}</a></div>
    </div>

    <div class="score-banner">
      <div>
        <div style="font-size: 12px; color: #94a3b8; text-transform: uppercase; font-weight: 600;">Overall Score</div>
        <div class="score-circle">${result.score}<span style="font-size: 20px; color: #94a3b8">/100</span></div>
      </div>
      <div class="summary-grid">
        <div class="summary-card" style="border-color: rgba(239, 68, 68, 0.3)"><div class="num" style="color: #ef4444">${result.errorsCount}</div><div style="font-size: 11px; color: #94a3b8">Errors</div></div>
        <div class="summary-card" style="border-color: rgba(245, 158, 11, 0.3)"><div class="num" style="color: #f59e0b">${result.warningsCount}</div><div style="font-size: 11px; color: #94a3b8">Warnings</div></div>
        <div class="summary-card" style="border-color: rgba(59, 130, 246, 0.3)"><div class="num" style="color: #3b82f6">${result.infoCount}</div><div style="font-size: 11px; color: #94a3b8">Info</div></div>
      </div>
    </div>

    <h2>Issues Found (${result.issues.length})</h2>
    ${result.issues.length === 0 ? '<p style="color: #84cc16">No automated issues detected!</p>' : issuesHtml}

    <div class="disclaimer">
      Generated with Auzaar Pro Accessibility Tool. Automated audits test for standard structural barriers. Always perform manual user testing for complete compliance.
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
