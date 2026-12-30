import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDashboardData } from '../server/feeds.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/data');
const OUT_FILE = path.join(OUT_DIR, 'dashboard.json');

async function main() {
  console.log('Generating static CPLF dashboard snapshot...');
  const data = await getDashboardData({ refresh: true });
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(data), 'utf8');
  console.log(
    `Wrote ${OUT_FILE} — news: ${data.news?.length || 0}, tech: ${data.techNews?.length || 0}, podcasts: ${data.podcasts?.length || 0}, globeCountries: ${data.ransomware?.globeCountries?.length || 0}`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to generate dashboard snapshot:', err);
  process.exit(1);
});
