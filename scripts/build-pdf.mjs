import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';

// O PDF do guia fica versionado em base64 (texto, em partes) e é
// materializado em public/ a cada build, para o download funcionar.
const dir = new URL('../src/pdf-parts/', import.meta.url);
const parts = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort();
const b64 = parts.map((f) => readFileSync(new URL(f, dir), 'utf8')).join('');
mkdirSync(new URL('../public/', import.meta.url), { recursive: true });
writeFileSync(
  new URL('../public/guia-resumido-final-fantasy-vii.pdf', import.meta.url),
  Buffer.from(b64.replace(/\s/g, ''), 'base64'),
);
console.log('PDF do guia gerado em public/');
