# Guias PS1

Site de guias resumidos de jogos clássicos de PlayStation 1, em português do Brasil.
Catálogo atual (9 guias originais): Final Fantasy VII,
Final Fantasy Tactics, Warcraft II: The Dark Saga, Yu-Gi-Oh! Forbidden Memories,
Command & Conquer: Red Alert, Moto Racer, Metal Slug X, Medal of Honor e
CTR: Crash Team Racing. Os dados de cada guia ficam em `src/guides/*.json`
(o FFVII fica em `src/guide.json`).

## Rodar local

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Todos os guias têm PDF para baixar em `public/guia-resumido-<slug>.pdf`,
gerados do conteúdo original por `scripts/generate-pdfs.py` (requer reportlab);
o PDF do FFVII fica versionado em base64 em `src/pdf-parts/` e é
materializado em `public/` durante o build (`scripts/build-pdf.mjs`).
O cabeçalho tem busca por nome de jogo, visível em todas as páginas.

Guias escritos de forma original, para fãs. Sem afiliação com a Square Enix.

As imagens de fundo (`public/art/*.jpg`) e os PDFs dos guias ficam
versionados em base64 como texto em `src/assets-b64/` e são gerados em
`public/` durante o build (`scripts/build-assets.mjs`). Ao clonar o
repositório, rode `npm run build` (ou o script) para materializar os
arquivos reais.
