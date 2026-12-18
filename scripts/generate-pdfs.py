#!/usr/bin/env python3
"""Gera PDFs dos guias a partir de src/guides/*.json (conteúdo original).

Uso: python3 scripts/generate-pdfs.py  (requer reportlab)
Os PDFs vão para public/guia-resumido-<slug>.pdf.
O PDF do FFVII já existe e é mantido (não regenerado aqui).
"""
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (BaseDocTemplate, Frame, PageBreak,
                                PageTemplate, Paragraph, Spacer, Table,
                                TableStyle)

ROOT = Path(__file__).resolve().parent.parent
INK = colors.HexColor('#102a3a')
TEAL = colors.HexColor('#0d4a4a')
GOLD = colors.HexColor('#c9a44c')
MUTED = colors.HexColor('#5b6b78')

S = {
    'title': ParagraphStyle('title', fontName='Helvetica-Bold', fontSize=26,
                            leading=30, textColor=INK, spaceAfter=6),
    'subtitle': ParagraphStyle('subtitle', fontName='Helvetica-Bold',
                               fontSize=11, leading=14, textColor=GOLD,
                               spaceAfter=10),
    'intro': ParagraphStyle('intro', fontName='Helvetica', fontSize=11.5,
                            leading=16, textColor=colors.HexColor('#33475b'),
                            spaceAfter=12),
    'h2': ParagraphStyle('h2', fontName='Helvetica-Bold', fontSize=16,
                         leading=19, textColor=TEAL, spaceBefore=16,
                         spaceAfter=8, keepWithNext=1),
    'h3': ParagraphStyle('h3', fontName='Helvetica-Bold', fontSize=12.5,
                         leading=15, textColor=INK, spaceBefore=10,
                         spaceAfter=5, keepWithNext=1),
    'body': ParagraphStyle('body', fontName='Helvetica', fontSize=11,
                           leading=15.5, alignment=TA_LEFT, spaceAfter=7),
    'li': ParagraphStyle('li', parent=None, fontName='Helvetica', fontSize=11,
                         leading=15, leftIndent=14, firstLineIndent=0,
                         bulletIndent=4, spaceAfter=4),
    'toc': ParagraphStyle('toc', fontName='Helvetica', fontSize=11.5,
                          leading=17, textColor=TEAL),
    'cell': ParagraphStyle('cell', fontName='Helvetica', fontSize=9.5,
                           leading=12.5),
    'cellh': ParagraphStyle('cellh', fontName='Helvetica-Bold', fontSize=9.5,
                            leading=12.5, textColor=colors.white),
    'box': ParagraphStyle('box', fontName='Helvetica', fontSize=11,
                          leading=15, spaceAfter=0),
}
S['li'].parent = S['body']

BOX_BG = {
    'boss': colors.HexColor('#f3e7e2'),
    'tip': colors.HexColor('#e2f0ec'),
    'warn': colors.HexColor('#f7ecd2'),
}
BOX_BAR = {
    'boss': colors.HexColor('#b5502f'),
    'tip': colors.HexColor('#0d7a6d'),
    'warn': GOLD,
}


class GuideHTMLParser(HTMLParser):
    """Converte o HTML simples dos guias em flowables do reportlab."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.flow = []
        self.buf = []          # texto inline acumulado (markup reportlab)
        self.block = None      # tag do bloco atual: p/h3/li/td/th
        self.list_stack = []   # 'ul'/'ol'
        self.ol_count = []
        self.table = None      # lista de linhas
        self.row = None
        self.box = None        # classe boss/tip/warn ativa
        self.box_depth = 0
        self.skip_depth = 0    # dentro de .foot/.num/.page (FFVII)

    # -- helpers ---------------------------------------------------------
    def flush(self):
        text = ''.join(self.buf).strip()
        self.buf = []
        if not text:
            return
        if self.block in ('td', 'th'):
            style = S['cellh'] if self.block == 'th' else S['cell']
            self.row.append(Paragraph(text, style))
        elif self.block == 'h3':
            self.flow.append(Paragraph(text, S['h3']))
        elif self.block == 'li':
            if self.list_stack and self.list_stack[-1] == 'ol':
                self.ol_count[-1] += 1
                bullet = f"{self.ol_count[-1]}."
            else:
                bullet = '•'
            self.flow.append(Paragraph(text, S['li'], bulletText=bullet))
        elif self.box:
            t = Table([[Paragraph(text, S['box'])]], colWidths=[170 * mm])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), BOX_BG[self.box]),
                ('LINEBEFORE', (0, 0), (0, -1), 4, BOX_BAR[self.box]),
                ('LEFTPADDING', (0, 0), (-1, -1), 10),
                ('RIGHTPADDING', (0, 0), (-1, -1), 10),
                ('TOPPADDING', (0, 0), (-1, -1), 7),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
            ]))
            self.flow.append(t)
            self.flow.append(Spacer(1, 4 * mm))
        else:
            self.flow.append(Paragraph(text, S['body']))

    def finish_table(self):
        rows = [r for r in (self.table or []) if r]
        self.table = None
        if not rows:
            return
        ncols = max(len(r) for r in rows)
        rows = [r + [Paragraph('', S['cell'])] * (ncols - len(r)) for r in rows]
        # larguras proporcionais ao maior texto de cada coluna
        weights = []
        for c in range(ncols):
            weights.append(max(6, max(len(r[c].getPlainText()) for r in rows)))
        total = sum(weights)
        widths = [max(22 * mm, 170 * mm * w / total) for w in weights]
        scale = 170 * mm / sum(widths)
        widths = [w * scale for w in widths]
        t = Table(rows, colWidths=widths, repeatRows=1)
        style = [
            ('BACKGROUND', (0, 0), (-1, 0), INK),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 5),
            ('RIGHTPADDING', (0, 0), (-1, -1), 5),
            ('TOPPADDING', (0, 0), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('LINEBELOW', (0, 0), (-1, -2), 0.5, colors.HexColor('#ddd5c2')),
        ]
        t.setStyle(TableStyle(style))
        self.flow.append(t)
        self.flow.append(Spacer(1, 3 * mm))

    # -- parser ----------------------------------------------------------
    def handle_starttag(self, tag, attrs):
        cls = dict(attrs).get('class', '')
        if self.skip_depth:
            self.skip_depth += 1
            return
        if cls in ('foot', 'num'):
            self.skip_depth = 1
            return
        if tag == 'div' and cls in BOX_BG:
            self.flush()
            self.box = cls
            self.box_depth = 1
        elif tag == 'div' and self.box:
            self.box_depth += 1
        elif tag in ('ul', 'ol'):
            self.flush()
            self.list_stack.append(tag)
            self.ol_count.append(0)
        elif tag == 'table':
            self.flush()
            self.table = []
        elif tag == 'tr' and self.table is not None:
            self.row = []
        elif tag in ('p', 'h3', 'li', 'td', 'th'):
            self.flush()
            self.block = tag
        elif tag == 'strong':
            self.buf.append('<b>')
        elif tag == 'em':
            self.buf.append('<i>')
        elif tag == 'br':
            self.buf.append('<br/>')

    def handle_endtag(self, tag):
        if self.skip_depth:
            self.skip_depth -= 1
            return
        if tag == 'div' and self.box:
            self.box_depth -= 1
            if self.box_depth == 0:
                self.flush()
                self.box = None
        elif tag in ('ul', 'ol'):
            self.flush()
            if self.list_stack:
                self.list_stack.pop()
                self.ol_count.pop()
            self.flow.append(Spacer(1, 2 * mm))
        elif tag == 'table':
            self.flush()
            self.finish_table()
        elif tag == 'tr' and self.table is not None:
            self.flush()
            if self.row:
                self.table.append(self.row)
            self.row = None
        elif tag in ('p', 'h3', 'li', 'td', 'th'):
            self.flush()
            self.block = None
        elif tag == 'strong':
            self.buf.append('</b>')
        elif tag == 'em':
            self.buf.append('</i>')

    def handle_data(self, data):
        if self.skip_depth:
            return
        text = escape(re.sub(r'\s+', ' ', data))
        if text.strip() or self.buf:
            self.buf.append(text)


def html_to_flow(html):
    p = GuideHTMLParser()
    p.feed(html)
    p.flush()
    return p.flow


class GuideDoc(BaseDocTemplate):
    def __init__(self, filename, guide):
        super().__init__(filename, pagesize=A4,
                         leftMargin=20 * mm, rightMargin=20 * mm,
                         topMargin=18 * mm, bottomMargin=18 * mm,
                         title=f"{guide['title']} — Guia resumido | Guias PS1",
                         author='Guias PS1')
        frame = Frame(self.leftMargin, self.bottomMargin,
                      self.width, self.height, id='main')
        self.addPageTemplates([PageTemplate(id='page', frames=[frame],
                                            onPage=self._footer)])
        self.guide_title = guide['title']

    def _footer(self, canvas, doc):
        canvas.saveState()
        canvas.setFont('Helvetica', 8.5)
        canvas.setFillColor(MUTED)
        canvas.drawString(20 * mm, 12 * mm,
                          f"Guias PS1 — {self.guide_title} (guia resumido)")
        canvas.drawRightString(A4[0] - 20 * mm, 12 * mm, str(doc.page))
        canvas.restoreState()

    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph) and flowable.style.name == 'h2':
            text = flowable.getPlainText()
            key = f"sec-{abs(hash(text))}"
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(text, key, level=0, closed=False)


def build_pdf(guide, out_path):
    story = [
        Spacer(1, 22 * mm),
        Paragraph('GUIAS PS1 · CLÁSSICOS DO PLAYSTATION 1', S['subtitle']),
        Paragraph(escape(guide['title']), S['title']),
        Paragraph(f"Guia resumido · {escape(guide['genre'])} · {guide['year']}",
                  S['subtitle']),
        Paragraph(escape(guide['intro']), S['intro']),
        Paragraph('Guia escrito de forma original, para fãs, sem afiliação com '
                  'nenhuma desenvolvedora ou editora. Os nomes dos jogos '
                  'pertencem aos seus respectivos donos.', S['intro']),
        PageBreak(),
        Paragraph('Sumário', S['h2']),
    ]
    for i, s in enumerate(guide['sections'], 1):
        story.append(Paragraph(f"{i}. {escape(s['title'])}", S['toc']))
    for i, s in enumerate(guide['sections'], 1):
        story.append(Paragraph(f"{i}. {escape(s['title'])}", S['h2']))
        story.extend(html_to_flow(s['html']))
    GuideDoc(str(out_path), guide).build(story)


def main():
    guides_dir = ROOT / 'src' / 'guides'
    public = ROOT / 'public'
    public.mkdir(exist_ok=True)
    for path in sorted(guides_dir.glob('*.json')):
        guide = json.loads(path.read_text(encoding='utf-8'))
        out = public / f"guia-resumido-{guide['slug']}.pdf"
        build_pdf(guide, out)
        print(f"{out.name}: {out.stat().st_size} bytes, "
              f"{len(guide['sections'])} seções")


if __name__ == '__main__':
    main()
