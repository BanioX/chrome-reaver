// Rollt das Paket aus .cf aus: erst die Teil-Worker (s1, s2 ...), zuletzt der Haupt-Worker, der sie per Service-Binding braucht.
import { readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const dir = process.argv[2] ?? '.cf';
const parts = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && /^s\d+$/.test(d.name)).map((d) => d.name).sort();
for (const d of [...parts.map((n) => `${dir}/${n}`), dir]) execSync('npx -y wrangler@4 deploy', { cwd: d, stdio: 'inherit' });
