import ffviiGuide from '../guide.json';
import fft from './final-fantasy-tactics.json';
import warcraft2 from './warcraft-ii.json';
import yugioh from './yu-gi-oh-forbidden-memories.json';
import redAlert from './command-and-conquer-red-alert.json';
import motoRacer from './moto-racer.json';
import metalSlugX from './metal-slug-x.json';
import medalOfHonor from './medal-of-honor.json';
import ctr from './ctr-crash-team-racing.json';
import soulReaver from './legacy-of-kain-soul-reaver.json';
import castlevania from './castlevania-symphony-of-the-night.json';

export const PDF_URL = '/guia-resumido-final-fantasy-vii.pdf';

const ffvii = {
  slug: 'final-fantasy-vii',
  title: 'Final Fantasy VII',
  genre: 'RPG',
  year: 1997,
  description:
    'De Midgar à Cratera do Norte: os três discos, estratégias de chefes, matérias que mudam o jogo, Yuffie e Vincent, chocobo dourado e Weapons opcionais.',
  intro:
    'Passo a passo por discos, chefes e estratégias, matérias e itens importantes, personagens opcionais e os principais segredos — em linguagem direta, para consultar jogando.',
  pdf: PDF_URL,
  sections: ffviiGuide.sections,
};

// Cada guia tem PDF para baixar em public/guia-resumido-<slug>.pdf
// (gerados por scripts/generate-pdfs.py; o do FFVII já existia).
const withPdf = (guide) => ({
  ...guide,
  pdf: guide.pdf || `/guia-resumido-${guide.slug}.pdf`,
});

export const GUIDES = [
  ffvii,
  fft,
  warcraft2,
  yugioh,
  redAlert,
  motoRacer,
  metalSlugX,
  medalOfHonor,
  ctr,
  soulReaver,
  castlevania,
].map(withPdf);

export function findGuide(slug) {
  return GUIDES.find((g) => g.slug === slug) || null;
}
