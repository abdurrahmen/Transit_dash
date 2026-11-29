import fs from 'fs';
import path from 'path';

const queriesDir = path.resolve(process.cwd(), 'queries');
const outputFile = path.resolve(queriesDir, '_all.sql');

if (!fs.existsSync(queriesDir)) {
  fs.mkdirSync(queriesDir, { recursive: true });
}

const files = fs
  .readdirSync(queriesDir)
  .filter((f) => /^\d{3}[a-z]?_.*\.sql$/.test(f))
  .sort();

let bundled = `-- Transit DZ - Bundled SQL Migration File\n-- Generated on: ${new Date().toISOString()}\n-- Run in numeric order in Supabase SQL editor\n\n`;

if (files.length === 0) {
  bundled += `-- No SQL migrations defined yet (Milestone M0).\n`;
} else {
  for (const file of files) {
    const filePath = path.join(queriesDir, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    bundled += `-- ==========================================\n`;
    bundled += `-- File: ${file}\n`;
    bundled += `-- ==========================================\n\n`;
    bundled += content.trim() + '\n\n';
  }
}

fs.writeFileSync(outputFile, bundled, 'utf-8');
console.log(`Bundled ${files.length} SQL file(s) into queries/_all.sql`);
