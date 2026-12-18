import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

// Imagens (JPG) e PDFs ficam versionados em base64 (texto) em
// src/assets-b64/ e são materializados em public/ a cada build.
// Se o arquivo real já existir (ex.: enviado pelo GitHub), ele é mantido.
const dir = new URL('../src/assets-b64/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
for (const [name, target] of Object.entries(manifest)) {
  const out = new URL(`../${target}`, import.meta.url);
  if (existsSync(out)) continue;
  mkdirSync(dirname(out.pathname), { recursive: true });
  const b64 = readFileSync(new URL(name, dir), 'utf8').replace(/\s/g, '');
  writeFileSync(out, Buffer.from(b64, 'base64'));
}
console.log('Imagens e PDFs materializados em public/');
