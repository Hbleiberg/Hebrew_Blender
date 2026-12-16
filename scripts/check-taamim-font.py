#!/usr/bin/env python3
"""Prove fonts/IvritSuiteTaamim.woff2 on every letter-plus-marks cluster of the Tanakh text the suite shows.

For each cluster of scripts/taamim-clusters.txt the font is shaped with HarfBuzz (the engine Chrome,
Edge and Firefox use) and every glyph is drawn into a bitmap at its shaped position. A cluster fails
when
  * a character has no glyph,
  * two marks touch (their ink, grown by a small margin, overlaps),
  * a mark touches its letter (a dagesh or a dot that belongs inside or on the letter is exempt), or
  * a mark hangs further past the letter than OVERHANG allows (an unplaced mark does).
A second pass shapes each cluster without its cantillation in this font and in Frank Ruhl Libre and
compares the two pictures: a letter that carries a te'am must be the letter beside it. Three kinds of
cluster are left out of that pass, because Frank Ruhl Libre itself leaves their marks unplaced and
this font places them: two vowels under one letter, a rafe, and a vowel on a final letter.

Run:  python3 scripts/check-taamim-font.py [--font PATH] [--show N] [--png DIR]
      --font PATH   check another font (the old Noto subset, to count what the new one fixes)
      --show N      print the first N failures of each kind (default 12)
      --png DIR     write a picture of each printed failure
Exit code 1 when a cluster fails. Needs: pip install fonttools brotli uharfbuzz pillow
"""
import os
import sys
from collections import Counter

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXTURE = os.path.join(ROOT, 'scripts', 'taamim-clusters.txt')
DEFAULT_FONT = os.path.join(ROOT, 'fonts', 'IvritSuiteTaamim.woff2')
LETTERS_FONT = os.path.join(ROOT, 'fonts', 'FrankRuhlLibre-Regular.ttf')

S = 4                      # font units per pixel
X0, Y0, W, H = -900, -520, 2400, 1700    # the window, in font units
MARGIN = 10                # two marks nearer than this (font units) count as touching
OVERHANG = 300             # a mark may hang this far past its letter's advance box (a zarqa beside lamed's
                           # ascender and a row of four marks under a vav reach about 250)
TEAMIM = set(range(0x0591, 0x05B0))
INSIDE_OK = {0x05BC, 0x05C1, 0x05C2}     # dagesh, shin dot, sin dot: part of the letter
BELOW_VOWELS = set(range(0x05B0, 0x05BC)) - {0x05B9, 0x05BA} | {0x05C7}
FINALS = {0x05DD, 0x05DF, 0x05E3, 0x05E5}   # Frank Ruhl Libre gives these no vowel anchor


def frank_ruhl_gap(bare):
    """True for a cluster Frank Ruhl Libre does not place itself (see the module text)."""
    cps = [ord(ch) for ch in bare]
    return (0x05BF in cps or sum(cp in BELOW_VOWELS for cp in cps) > 1
            or (cps[0] in FINALS and any(cp in BELOW_VOWELS for cp in cps)))


class Flat(BasePen):
    def __init__(self, gs):
        super().__init__(gs)
        self.contours = []

    def _moveTo(self, pt):
        self.contours.append([pt])

    def _lineTo(self, pt):
        self.contours[-1].append(pt)

    def _curveToOne(self, p1, p2, p3):
        p0 = self.contours[-1][-1]
        for i in range(1, 13):
            t = i / 12
            mt = 1 - t
            self.contours[-1].append((mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0],
                                      mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1]))


class Face:
    def __init__(self, path, instance=None):
        self.tt = TTFont(path)
        if instance and 'fvar' in self.tt:
            instancer.instantiateVariableFont(self.tt, instance, inplace=True)
            import io
            buf = io.BytesIO()
            self.tt.save(buf)
            data = buf.getvalue()
            self.tt = TTFont(io.BytesIO(data))
        elif self.tt.flavor:                           # HarfBuzz reads a bare font, not a woff2
            import io
            self.tt.flavor = None
            buf = io.BytesIO()
            self.tt.save(buf)
            data = buf.getvalue()
            self.tt = TTFont(io.BytesIO(data))
        else:
            data = open(path, 'rb').read()
        self.hb = hb.Font(hb.Face(data))
        self.gs = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        self.cmap = self.tt.getBestCmap()
        gdef = self.tt['GDEF'].table.GlyphClassDef.classDefs if 'GDEF' in self.tt else {}
        self.is_mark = {g for g, c in gdef.items() if c == 3}
        self._outline = {}

    def outline(self, name):
        if name not in self._outline:
            pen = Flat(self.gs)
            self.gs[name].draw(pen)
            self._outline[name] = [c for c in pen.contours if len(c) > 2]
        return self._outline[name]

    def shape(self, text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.direction = 'rtl'
        buf.script = 'Hebr'
        buf.language = 'he'
        hb.shape(self.hb, buf)
        out, x = [], 0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            out.append((self.order[info.codepoint], x + pos.x_offset, pos.y_offset, pos.x_advance))
            x += pos.x_advance
        return out


def draw(face, name, dx, dy):
    im = Image.new('1', (W // S, H // S), 0)
    d = ImageDraw.Draw(im)
    for c in face.outline(name):
        d.polygon([((x + dx - X0) / S, (H - (y + dy - Y0)) / S) for x, y in c], fill=1)
    return im


def grow(im, units):
    n = max(1, int(round(units / S)))
    return im.filter(ImageFilter.MaxFilter(2 * n + 1))


def picture(face, glyphs):
    im = Image.new('1', (W // S, H // S), 0)
    for name, x, y, _ in glyphs:
        im = ImageChops.logical_or(im, draw(face, name, x, y))
    return im


def check_cluster(face, text):
    """Returns a list of failure kinds for one cluster."""
    missing = [c for c in text if ord(c) not in face.cmap and ord(c) not in (0x200C, 0x200D)]
    if missing:
        return ['no glyph'], None
    glyphs = [g for g in face.shape(text) if face.outline(g[0]) or g[3]]   # drop the invisible glyph a CGJ becomes
    fails = []
    base = [g for g in glyphs if g[0] not in face.is_mark]
    marks = [g for g in glyphs if g[0] in face.is_mark and face.outline(g[0])]
    if not base:
        return ['no letter'], glyphs
    bname, bx, _, badv = base[0]
    bim = draw(face, *base[0][:3])
    rev = {}
    for cp, g in face.cmap.items():
        rev.setdefault(g, cp)
    ims = [(g, draw(face, g[0], g[1], g[2])) for g in marks]
    for i, (g, im) in enumerate(ims):
        cp = rev.get(g[0])
        box = im.getbbox()
        if not box:
            continue
        left, right = box[0] * S + X0, box[2] * S + X0
        if cp not in INSIDE_OK and ImageChops.logical_and(im, bim).getbbox():
            fails.append('mark on letter')
        if left < bx - OVERHANG or right > bx + badv + OVERHANG:
            fails.append('overhang')
        for g2, im2 in ims[i + 1:]:
            if ImageChops.logical_and(grow(im, MARGIN / 2), grow(im2, MARGIN / 2)).getbbox():
                fails.append('marks touch')
    return sorted(set(fails)), glyphs


def main():
    args = sys.argv[1:]
    path = args[args.index('--font') + 1] if '--font' in args else DEFAULT_FONT
    show = int(args[args.index('--show') + 1]) if '--show' in args else 12
    png = args[args.index('--png') + 1] if '--png' in args else None
    face = Face(path)
    clusters = []
    for line in open(FIXTURE, encoding='utf-8'):
        if line.startswith('#') or '\t' not in line:
            continue
        n, c = line.rstrip('\n').split('\t')
        clusters.append((int(n), c))
    total = sum(n for n, _ in clusters)
    kinds, weight, examples = Counter(), Counter(), {}
    checked = 0
    for n, c in clusters:
        if not any(ord(ch) in TEAMIM for ch in c):
            continue                                   # a cluster without a te'am is Frank Ruhl's to draw
        checked += 1
        fails, glyphs = check_cluster(face, c)
        for k in fails:
            kinds[k] += 1
            weight[k] += n
            examples.setdefault(k, []).append((n, c, glyphs))
    print('%s' % os.path.relpath(path, ROOT))
    print('  %d clusters with cantillation (%d in all, %d occurrences)' % (checked, len(clusters), total))
    bad = 0
    for k in sorted(kinds):
        bad += kinds[k]
        print('  FAIL %-15s %5d clusters, %6d occurrences' % (k, kinds[k], weight[k]))
        for n, c, glyphs in examples[k][:show]:
            print('       %6d  %s  %s' % (n, ' '.join('%04X' % ord(x) for x in c), c))
            if png and glyphs:
                os.makedirs(png, exist_ok=True)
                picture(face, glyphs).convert('L').point(lambda v: 255 - v).save(
                    os.path.join(png, '%s-%s.png' % (k.replace(' ', '_'), '_'.join('%04X' % ord(x) for x in c))))
    if not bad:
        print('  ok: no cluster fails')

    # The letters: without its cantillation, each cluster must draw as Frank Ruhl Libre draws it.
    differ = gaps = 0
    if path == DEFAULT_FONT and '--no-letters' not in args:
        ref = Face(LETTERS_FONT, {'wght': 400})
        seen = set()
        for n, c in clusters:
            bare = ''.join(ch for ch in c if ord(ch) not in TEAMIM and ord(ch) != 0x034F and ord(ch) != 0x05BD
                           and ord(ch) not in (0x05C4, 0x05C5))
            if bare in seen:
                continue
            seen.add(bare)
            if frank_ruhl_gap(bare):
                gaps += 1
                continue
            a, b = picture(face, face.shape(bare)), picture(ref, ref.shape(bare))
            if ImageChops.logical_xor(a, b).filter(ImageFilter.MinFilter(3)).getbbox():
                differ += 1
                if differ <= show:
                    print('  DIFFERS from Frank Ruhl Libre: %s  %s' % (' '.join('%04X' % ord(x) for x in bare), bare))
                    if png:
                        os.makedirs(png, exist_ok=True)
                        Image.merge('RGB', [a.convert('L').point(lambda v: 255 - v), b.convert('L').point(lambda v: 255 - v),
                                            b.convert('L').point(lambda v: 255 - v)]).save(
                            os.path.join(png, 'differs-%s.png' % '_'.join('%04X' % ord(x) for x in bare)))
        print('  letters: %d clusters without cantillation compared with Frank Ruhl Libre, %d differ '
              '(%d more left out: Frank Ruhl Libre does not place their marks)' % (len(seen) - gaps, differ, gaps))
    sys.exit(1 if bad or differ else 0)


if __name__ == '__main__':
    main()
