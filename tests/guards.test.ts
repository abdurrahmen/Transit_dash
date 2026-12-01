import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const forbidden: [string, RegExp][] = [
  ['physical direction', /\b(?:ml|mr|pl|pr)-(?:\d|\[|px|auto)/],
  ['physical direction', /\b(?:left|right)-(?:\d|\[|px|full|auto|1\/2)/],
  ['physical direction', /\btext-(?:left|right)\b/],
  ['physical direction', /\b(?:rounded|border)-(?:l|r|tl|tr|bl|br)(?:-|\b)/],
  ['physical direction', /\bslide-(?:in|out)-(?:from|to)-(?:left|right)/],
  ['raw colour', /#[0-9a-fA-F]{3,8}\b/],
  ['palette colour', /\b(?:bg|text|border|ring|fill|stroke|from|to|via)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/],
  ['black or white', /\b(?:bg|text|border)-(?:white|black)\b/],
  ['formatting outside lib/format', /toLocale(?:Date|Time)?String|new Intl\.(?:NumberFormat|DateTimeFormat)/],
  ['date clock outside lib/format', /toISOString\(\)\.(?:slice|split)|setHours\(\s*0/],
  ['role name in code', /['"](?:owner|chef_declarant|declarant|documentation_clerk|port_agent|accountant)['"]/],
  ['service-role key or getSession', /service_role|SERVICE_ROLE|auth\.getSession\(/],
  ['select star', /\.select\(\s*['"]\*['"]/],
  ['hard-coded JSX prop text', /\b(?:placeholder|aria-label|title|alt)=(?:"[^"]*\p{L}[^"]*"|'[^']*\p{L}[^']*')/u],
];

function getAllFiles(dir: string, fileList: string[] = []): string[] {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.next' && file !== '.git') {
        getAllFiles(filePath, fileList);
      }
    } else if (/\.(ts|tsx|css)$/.test(file)) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

describe('Guard tests', () => {
  const rootDirs = ['app', 'components', 'lib'];
  const allFiles: string[] = [];

  for (const dir of rootDirs) {
    getAllFiles(path.resolve(process.cwd(), dir), allFiles);
  }

  it('scans code files and verifies no forbidden patterns exist', () => {
    const violations: string[] = [];

    for (const filePath of allFiles) {
      const relativePath = path.relative(process.cwd(), filePath);
      const isGlobalsCss = relativePath === 'app/globals.css';
      const isLibFormat = relativePath.startsWith('lib/format');
      const isDomainRoles = relativePath === 'lib/domain/roles.ts';

      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');

      lines.forEach((line, index) => {
        const trimmed = line.trim();
        // Skip comment lines or lines with guard-ok
        if (/\/\/\s*guard-ok:\s*.+/.test(line)) {
          return;
        }

        for (const [name, regex] of forbidden) {
          // Exceptions per PROMPT.md
          if (name === 'raw colour' && isGlobalsCss) continue;
          if (name === 'formatting outside lib/format' && isLibFormat) continue;
          if (name === 'date clock outside lib/format' && isLibFormat) continue;
          if (name === 'role name in code' && isDomainRoles) continue;

          if (regex.test(line)) {
            violations.push(
              `${relativePath}:${index + 1} [${name}] violation in: "${trimmed}"`
            );
          }
        }
      });
    }

    if (violations.length > 0) {
      console.error('Guard violations:\n' + violations.join('\n'));
    }
    expect(violations).toEqual([]);
  });
});
