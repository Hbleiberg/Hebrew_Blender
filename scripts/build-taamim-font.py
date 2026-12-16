#!/usr/bin/env python3
"""Build fonts/IvritSuiteTaamim.woff2, the te'amim fallback face every Hebrew font stack ends with.

Why it exists: Frank Ruhl Libre (the suite's default Hebrew face) has no cantillation glyphs, and a
browser falls back per grapheme cluster, so every letter that carries a te'am is drawn whole from the
fallback face. The first fallback was a plain subset of Noto Serif Hebrew: its letters are a tenth
taller than Frank Ruhl's (the letter with the trope looked bigger than its neighbours) and its marks
have one fixed anchor per group and no mark-to-mark rules (two marks of a group landed on each other,
and an accent sat at the letter's left edge whether or not a vowel was there).

What this builds: Frank Ruhl Libre's own Hebrew letters, dagesh forms and vowels (so a letter with a
te'am is the same letter as the one beside it), the cantillation glyphs of Noto Serif Hebrew scaled to
Frank Ruhl's size, and positioning rules generated here from the outlines:
  * marks under a letter form one row, right to left in reading order, centred under the letter where
    the letter is symmetric; a lone accent sits where a lone vowel would;
  * yetiv and dehi (prepositive) sit to the right of the vowel;
  * accents above sit over the middle of the letter (beside lamed's ascender), move aside or up when a
    holam is in the way, and two of them stand side by side;
  * pashta, telisha qetana, segol and zinor (postpositive) sit over the letter's left end, telisha
    gedola and geresh muqdam (prepositive) over its right end.

Both sources are SIL OFL 1.1 without a Reserved Font Name, so the result is OFL 1.1 under its own
name (fonts/IvritSuiteTaamim-LICENSE.txt).

Run:   python3 scripts/build-taamim-font.py            (needs: pip install fonttools brotli)
Check: python3 scripts/check-taamim-font.py            (needs: pip install fonttools uharfbuzz pillow)
"""
import os
import sys

from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.basePen import BasePen
from fontTools.pens.roundingPen import RoundingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_LETTERS = os.path.join(ROOT, 'fonts', 'FrankRuhlLibre-Regular.ttf')
SRC_MARKS = os.path.join(ROOT, 'fonts', 'NotoSerifHebrew-Taamim.ttf')
OUT = os.path.join(ROOT, 'fonts', 'IvritSuiteTaamim.woff2')
VERSION = '1.000'

# ── What comes from where ────────────────────────────────────────────────────────────────────────
LETTERS = ['uni%04X' % c for c in range(0x05D0, 0x05EB)]
# Frank Ruhl's own precomposed forms: letter + dagesh, and shin with its dots (with and without dagesh).
DAGESH_FORMS = {
    'uni05D0': 'uniFB30', 'uni05D1': 'uniFB31', 'uni05D2': 'uniFB32', 'uni05D3': 'uniFB33',
    'uni05D4': 'uniFB34', 'uni05D5': 'uniFB35', 'uni05D6': 'uniFB36', 'uni05D8': 'uniFB38',
    'uni05D9': 'uniFB39', 'uni05DA': 'uniFB3A', 'uni05DB': 'uniFB3B', 'uni05DC': 'uniFB3C',
    'uni05DE': 'uniFB3E', 'uni05E0': 'uniFB40', 'uni05E1': 'uniFB41', 'uni05E3': 'uniFB43',
    'uni05E4': 'uniFB44', 'uni05E6': 'uniFB46', 'uni05E7': 'uniFB47', 'uni05E8': 'uniFB48',
    'uni05E9': 'uniFB49', 'uni05EA': 'uniFB4A',
}
SHIN, SHIN_DOT, SIN_DOT, DAGESH = 'uni05E9', 'uni05C1', 'uni05C2', 'uni05BC'
SHIN_FORMS = {'shin': 'uniFB2A', 'sin': 'uniFB2B', 'shin_dagesh': 'uniFB2C', 'sin_dagesh': 'uniFB2D'}
VOWELS = ['uni05B0', 'uni05B1', 'uni05B2', 'uni05B3', 'uni05B4', 'uni05B5', 'uni05B6', 'uni05B7',
          'uni05B8', 'uni05BB', 'uni05C7']
HOLAMS = ['uni05B9', 'uni05BA']
METEG, RAFE = 'uni05BD', 'uni05BF'
FRL_OTHER = ['.notdef', 'space', 'uni05BE', 'uni05C0', 'uni05C3', 'uni05F0', 'uni05F1', 'uni05F2',
             'uni05F3', 'uni05F4', 'uni200C', 'uni200D']
FRL_GLYPHS = (FRL_OTHER + LETTERS + sorted(DAGESH_FORMS.values()) + sorted(SHIN_FORMS.values())
              + VOWELS + HOLAMS + [DAGESH, METEG, RAFE, SHIN_DOT, SIN_DOT])

# Cantillation marks (and the few signs Frank Ruhl lacks), taken from the Noto subset.
BELOW_ACC = ['uni0591', 'uni0596', 'uni059B', 'uni05A2', 'uni05A3', 'uni05A4', 'uni05A5', 'uni05A6',
             'uni05A7', 'uni05AA', 'uni05C5']          # in the row, left of the vowel (uni05C5: lower dot)
PRE_BELOW = ['uni059A', 'uni05AD']                     # yetiv, dehi: right of the vowel
ABOVE_C = ['uni0593', 'uni0594', 'uni0595', 'uni0597', 'uni0598', 'uni059C', 'uni059E', 'uni059F',
           'uni05A1', 'uni05A8', 'uni05AB', 'uni05AC', 'uni05AF', 'uni05C4']   # over the letter's middle
PRE_ABOVE = ['uni05A0', 'uni059D']                     # telisha gedola, geresh muqdam: right end
POST_ABOVE = ['uni0599', 'uni05A9', 'uni0592', 'uni05AE']   # pashta, telisha qetana, segol, zinor: left end
NOTO_MARKS = BELOW_ACC + PRE_BELOW + ABOVE_C + PRE_ABOVE + POST_ABOVE
NOTO_SPACING = ['uni05C6', 'uni25CC']                  # nun hafukha, dotted circle
CGJ = 'uni034F'                                         # added empty: Sefaria's text uses it between marks

# ── Design constants (font units, 1000 per em) ───────────────────────────────────────────────────
LETTER_TOP = 586          # Frank Ruhl's Hebrew letter height
NOTO_LETTER_TOP = 647     # Noto Serif Hebrew's
K = LETTER_TOP / NOTO_LETTER_TOP
BELOW_DY = -10            # scaled Noto accents sit a little higher than Frank Ruhl's vowels
ABOVE_REF = 611           # the line Frank Ruhl's holam stands on: 25 above the letter
ABOVE_GAP = ABOVE_REF - LETTER_TOP
ROW_GAP = 34              # between two marks of the row under a letter
ABOVE_ROW_GAP = 26        # between two accents above a letter
HOLAM_GAP = 18            # between a holam (or a baked sin / shin dot) and an accent beside it
STACK_GAP = 14            # between a holam and an accent raised over it
CENTER_TOL = 45           # a letter whose vowel anchor is this near its middle gets a centred row
DESCENDERS = {'uni05DA', 'uniFB3A', 'uni05DF', 'uni05E3', 'uniFB43', 'uni05E5', 'uni05E7', 'uniFB47'}


class FlatPen(BasePen):
    """Collects an outline as points (curves sampled), for bounds and profiles."""

    def __init__(self, glyphSet):
        super().__init__(glyphSet)
        self.pts = []
        self._cur = None

    def _moveTo(self, pt):
        self._cur = pt
        self.pts.append(pt)

    def _lineTo(self, pt):
        x0, y0 = self._cur
        x1, y1 = pt
        n = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) // 4))
        for i in range(1, n + 1):
            t = i / n
            self.pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
        self._cur = pt

    def _curveToOne(self, p1, p2, p3):
        p0 = self._cur
        for i in range(1, 25):
            t = i / 24
            mt = 1 - t
            self.pts.append((mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0],
                             mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1]))
        self._cur = p3


class Ink:
    def __init__(self, glyphSet, name):
        pen = FlatPen(glyphSet)
        glyphSet[name].draw(pen)
        self.pts = pen.pts
        xs = [p[0] for p in self.pts]
        ys = [p[1] for p in self.pts]
        self.xmin, self.xmax, self.ymin, self.ymax = min(xs), max(xs), min(ys), max(ys)
        self.w = self.xmax - self.xmin
        self.cx = (self.xmin + self.xmax) / 2

    def top(self, x0, x1):
        ys = [y for x, y in self.pts if x0 <= x <= x1]
        return max(ys) if ys else None

    def low_span(self, level):
        """x range of the ink that drops below `level` (a descender), or None."""
        xs = [x for x, y in self.pts if y < level]
        return (min(xs), max(xs)) if xs else None

    def high_span(self, level):
        """x range of the ink that rises above `level` (lamed's ascender), or None."""
        xs = [x for x, y in self.pts if y > level]
        return (min(xs), max(xs)) if xs else None


def r(v):
    return int(round(v))


def main():
    # 1. Frank Ruhl Libre at weight 400, cut down to the Hebrew letters, dagesh forms and vowels.
    frl = TTFont(SRC_LETTERS)
    instancer.instantiateVariableFont(frl, {'wght': 400}, inplace=True)
    gpos = frl['GPOS'].table
    frl_base, frl_mark = {}, {}
    for lk in gpos.LookupList.Lookup:
        if lk.LookupType != 4:
            continue
        for st in lk.SubTable:
            for g, rec in zip(st.MarkCoverage.glyphs, st.MarkArray.MarkRecord):
                frl_mark[g] = (rec.Class, rec.MarkAnchor.XCoordinate, rec.MarkAnchor.YCoordinate)
            for g, rec in zip(st.BaseCoverage.glyphs, st.BaseArray.BaseRecord):
                frl_base[g] = [(a.XCoordinate, a.YCoordinate) if a else None for a in rec.BaseAnchor]
    C_SHIN, C_BELOW, C_HOLAM, C_DAGESH, C_SIN = 0, 1, 2, 3, 5     # Frank Ruhl's mark classes
    missing = [g for g in FRL_GLYPHS if g not in frl.getGlyphOrder()]
    if missing:
        sys.exit('Frank Ruhl Libre lacks: ' + ' '.join(missing))

    opts = subset.Options()
    opts.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'STAT', 'DSIG', 'MVAR', 'HVAR', 'avar', 'fvar', 'gvar']
    opts.glyph_names = True
    opts.notdef_outline = True
    opts.name_IDs = ['*']
    opts.layout_features = []
    sub = subset.Subsetter(opts)
    sub.populate(glyphs=FRL_GLYPHS)
    sub.subset(frl)
    font = frl

    # 2. The cantillation glyphs from Noto Serif Hebrew, scaled to Frank Ruhl's letter height.
    noto = TTFont(SRC_MARKS)
    noto_gs = noto.getGlyphSet()
    order = font.getGlyphOrder()

    def take(name, dy=0.0):
        pen = TTGlyphPen(None)
        noto_gs[name].draw(TransformPen(RoundingPen(pen), (K, 0, 0, K, 0, dy)))
        font['glyf'][name] = pen.glyph()
        font['hmtx'][name] = (r(noto['hmtx'][name][0] * K), 0)
        if name not in order:
            order.append(name)

    for g in NOTO_MARKS:
        below = g in BELOW_ACC or g in PRE_BELOW
        take(g, BELOW_DY if below else ABOVE_REF - 640 * K)   # 640: the lowest foot of Noto's upper accents
    for g in NOTO_SPACING:
        take(g)
    font['glyf'][CGJ] = TTGlyphPen(None).glyph()
    font['hmtx'][CGJ] = (0, 0)
    if CGJ not in order:
        order.append(CGJ)
    order = list(dict.fromkeys(order))
    font.setGlyphOrder(order)
    font['glyf'].setGlyphOrder(order)
    for name in NOTO_MARKS + NOTO_SPACING + [CGJ]:
        font['glyf'][name].recalcBounds(font['glyf'])
        font['hmtx'][name] = (font['hmtx'][name][0], getattr(font['glyf'][name], 'xMin', 0) or 0)
    for table in font['cmap'].tables:
        if table.isUnicode():
            for name in NOTO_MARKS + NOTO_SPACING + [CGJ]:
                table.cmap[int(name[3:], 16)] = name
    font['maxp'].numGlyphs = len(order)

    gs = font.getGlyphSet()
    ink = {g: Ink(gs, g) for g in order if g not in (CGJ, 'space', 'uni200C', 'uni200D', '.notdef')}

    # 3. Base anchors. Letters Frank Ruhl gives no vowel anchor (the finals) get one from their ink.
    plain_of = {v: k for k, v in DAGESH_FORMS.items()}
    plain_of.update({v: SHIN for v in SHIN_FORMS.values()})
    bases = LETTERS + sorted(DAGESH_FORMS.values()) + sorted(SHIN_FORMS.values()) + ['uni25CC', 'uni05F0', 'uni05F1', 'uni05F2']
    B = {}
    for b in bases:
        i = ink[b]
        fa = frl_base.get(b) or frl_base.get(plain_of.get(b, '')) or [None] * 8
        circle = b == 'uni25CC'
        desc = None if circle else i.low_span(-40)
        below = fa[C_BELOW]
        if not below:                                  # the finals: Frank Ruhl gives them no vowel anchor
            if desc and desc[0] > i.cx:
                below = (min(i.cx, desc[0] - 75), 0)   # left of a stem that descends on the right
            elif desc:
                below = (desc[0] - 24 - ink['uni05B8'].w / 2, 0)   # final nun is all stem: a qamats ends short of it
            else:
                below = (i.cx, 0)
        left_desc = desc if desc and desc[1] < below[0] - 20 and below[1] == 0 else None   # qof's leg
        holam = fa[C_HOLAM] or (i.xmin + 10, 468)
        dagesh = fa[C_DAGESH] or (i.cx, 278)
        roof = i.ymax if circle else LETTER_TOP
        above_x, asc = i.cx, i.high_span(LETTER_TOP + 30) if not circle else None
        # a baked shin / sin dot rises above the letter too: only a real ascender (lamed) counts
        if asc and b in SHIN_FORMS.values():
            asc = None
        if asc:
            above_x = (asc[1] + 14 + i.xmax) / 2
        hol_dot = ink['uni05B9']
        hol_dx = holam[0] - frl_mark['uni05B9'][1]
        baked_left = baked_right = None                    # baked dots: sin at the left, shin at the right
        if b in (SHIN_FORMS['sin'], SHIN_FORMS['sin_dagesh']):
            baked_left = (frl_base[SHIN][C_SIN][0] - 37, frl_base[SHIN][C_SIN][0] + 37)
        if b in (SHIN_FORMS['shin'], SHIN_FORMS['shin_dagesh']):
            baked_right = (frl_base[SHIN][C_SHIN][0] - 37, frl_base[SHIN][C_SHIN][0] + 37)
        B[b] = dict(ink=i, below=below, holam=holam, dagesh=dagesh, roof=roof, above_x=above_x, asc=asc,
                    hol_l=hol_dot.xmin + hol_dx, hol_r=hol_dot.xmax + hol_dx,
                    hol_top=hol_dot.ymax + holam[1] - frl_mark['uni05B9'][2],
                    baked_left=baked_left, baked_right=baked_right, left_desc=left_desc,
                    centred=(b not in DESCENDERS and abs(below[0] - i.cx) <= CENTER_TOL and below[1] == 0),
                    shin=frl_base.get(b, [None] * 8)[C_SHIN] if b == SHIN else None,
                    sin=frl_base.get(b, [None] * 8)[C_SIN] if b == SHIN else None)
    circ = B['uni25CC']
    circ['below'] = (circ['ink'].cx, 0)
    circ['holam'] = (circ['ink'].xmin + 30, 468 - (LETTER_TOP - circ['roof']))
    circ['hol_l'] = ink['uni05B9'].xmin + circ['holam'][0] - frl_mark['uni05B9'][1]
    circ['hol_r'] = ink['uni05B9'].xmax + circ['holam'][0] - frl_mark['uni05B9'][1]
    circ['hol_top'] = ink['uni05B9'].ymax - (LETTER_TOP - circ['roof'])
    circ['dagesh'] = (circ['ink'].cx, (circ['ink'].ymin + circ['ink'].ymax) / 2 + 278 - frl_mark[DAGESH][2] + 0)
    circ['shin'] = (circ['ink'].xmax - 20, 468 - (LETTER_TOP - circ['roof']))
    circ['sin'] = (circ['ink'].xmin + 20, 468 - (LETTER_TOP - circ['roof']))
    circ['centred'] = True

    row_marks = VOWELS + [METEG] + BELOW_ACC          # everything that can stand in the row
    above_c = ABOVE_C + [RAFE]
    above_all = above_c + PRE_ABOVE + POST_ABOVE

    def above_y(b):
        return B[b]['roof'] + ABOVE_GAP

    def above_centre_left(b, m):                       # left ink edge of accent m centred on base b
        return B[b]['above_x'] - ink[m].w / 2

    def post_right(b, m):
        """Right ink edge of a postpositive accent on base b (no holam)."""
        i, w = B[b]['ink'], ink[m].w
        if B[b]['asc']:
            right = B[b]['asc'][0] - 12                # beside lamed's ascender, never across it
        else:
            right = min(i.xmin + 25 + w / 2, i.xmin + 120)
        if B[b]['baked_left']:
            right = min(right, B[b]['baked_left'][0] - HOLAM_GAP)
        return right

    def pre_left(b, m):
        """Left ink edge of a prepositive upper accent on base b."""
        i, w = B[b]['ink'], ink[m].w
        left = max(i.xmax - 25 - w / 2, i.xmax - 120)
        if B[b]['baked_right']:
            left = max(left, B[b]['baked_right'][1] + HOLAM_GAP)
        return left

    fea = []
    A = fea.append
    A('languagesystem DFLT dflt;')
    A('languagesystem hebr dflt;')

    def glyph_class(name, glyphs):
        A('@%s = [%s];' % (name, ' '.join(glyphs)))

    glyph_class('BASES', bases + ['uni05BE', 'uni05C0', 'uni05C3', 'uni05C6', 'uni05F3', 'uni05F4', 'space'])
    marks_all = VOWELS + HOLAMS + [DAGESH, METEG, RAFE, SHIN_DOT, SIN_DOT] + NOTO_MARKS + [CGJ]
    glyph_class('MARKS', marks_all)
    glyph_class('ROW', row_marks)
    glyph_class('PRE_SET', VOWELS + PRE_BELOW)
    glyph_class('PRE_METEG_SET', [METEG] + PRE_BELOW)
    glyph_class('DAGESH_SET', [DAGESH])
    glyph_class('SHIN_SET', [DAGESH, SHIN_DOT, SIN_DOT])
    glyph_class('UPPER', HOLAMS + above_all)
    glyph_class('CENTRED', [b for b in bases if B[b]['centred']])

    # ── GSUB: Frank Ruhl's own compositions, in either mark order, across the marks between ──
    A('feature ccmp {')
    A('  lookup ccmp_shin {')
    A('    lookupflag UseMarkFilteringSet @SHIN_SET;')
    A('    sub %s %s %s by %s;' % (SHIN, DAGESH, SHIN_DOT, SHIN_FORMS['shin_dagesh']))
    A('    sub %s %s %s by %s;' % (SHIN, SHIN_DOT, DAGESH, SHIN_FORMS['shin_dagesh']))
    A('    sub %s %s %s by %s;' % (SHIN, DAGESH, SIN_DOT, SHIN_FORMS['sin_dagesh']))
    A('    sub %s %s %s by %s;' % (SHIN, SIN_DOT, DAGESH, SHIN_FORMS['sin_dagesh']))
    A('    sub %s %s by %s;' % (SHIN, SHIN_DOT, SHIN_FORMS['shin']))
    A('    sub %s %s by %s;' % (SHIN, SIN_DOT, SHIN_FORMS['sin']))
    A('  } ccmp_shin;')
    A('  lookup ccmp_dagesh {')
    A('    lookupflag UseMarkFilteringSet @DAGESH_SET;')
    for plain, form in DAGESH_FORMS.items():
        A('    sub %s %s by %s;' % (plain, DAGESH, form))
    A('  } ccmp_dagesh;')
    A('} ccmp;')

    # ── Mark classes ──
    def mark_class(name, anchors):
        for g, (x, y) in anchors:
            A('markClass %s <anchor %d %d> @%s;' % (g, r(x), r(y), name))

    mark_class('mVOWEL', [(g, frl_mark[g][1:]) for g in VOWELS])
    mark_class('mVOWEL', [(g, (ink[g].cx, 0)) for g in [METEG] + BELOW_ACC])   # a lone accent stands where a vowel would
    mark_class('mHOLAM', [(g, frl_mark[g][1:]) for g in HOLAMS])
    mark_class('mDAGESH', [(DAGESH, frl_mark[DAGESH][1:])])
    mark_class('mSHIN', [(SHIN_DOT, frl_mark[SHIN_DOT][1:])])
    mark_class('mSIN', [(SIN_DOT, frl_mark[SIN_DOT][1:])])
    mark_class('mABOVE', [(g, (ink[g].cx, ABOVE_REF)) for g in above_c])
    mark_class('mPREB', [(g, (ink[g].cx, 0)) for g in PRE_BELOW])
    for g in POST_ABOVE + PRE_ABOVE:
        mark_class('m_' + g, [(g, (ink[g].xmax if g in POST_ABOVE else ink[g].xmin, ABOVE_REF))])

    A('feature mark {')
    A('  lookup base_marks {')
    for b in bases:
        d = B[b]
        parts = ['<anchor %d %d> mark @mVOWEL' % (r(d['below'][0]), r(d['below'][1])),
                 '<anchor %d %d> mark @mHOLAM' % (r(d['holam'][0]), r(d['holam'][1])),
                 '<anchor %d %d> mark @mDAGESH' % (r(d['dagesh'][0]), r(d['dagesh'][1])),
                 '<anchor %d %d> mark @mABOVE' % (r(d['above_x']), r(above_y(b))),
                 '<anchor %d %d> mark @mPREB' % (r(d['ink'].xmax - 25), r(d['below'][1]))]
        if d['shin']:
            parts.append('<anchor %d %d> mark @mSHIN' % (r(d['shin'][0]), r(d['shin'][1])))
        if d['sin']:
            parts.append('<anchor %d %d> mark @mSIN' % (r(d['sin'][0]), r(d['sin'][1])))
        for g in POST_ABOVE:
            parts.append('<anchor %d %d> mark @m_%s' % (r(post_right(b, g)), r(above_y(b)), g))
        for g in PRE_ABOVE:
            parts.append('<anchor %d %d> mark @m_%s' % (r(pre_left(b, g)), r(above_y(b)), g))
        A('    pos base %s\n      %s;' % (b, '\n      '.join(parts)))
    A('  } base_marks;')
    A('} mark;')

    # ── An accent above a letter that also carries a holam ──
    # Centred accents: only where the two would touch. Beside the holam if the accent still ends over
    # the letter, else raised over it. Postpositive accents: left of the holam, always.
    holam_fix = {}                                     # accent -> [(base, x, y)] with the accent's LEFT edge at x
    for m in above_c + PRE_ABOVE:
        rows = []
        for b in bases:
            d = B[b]
            left = pre_left(b, m) if m in PRE_ABOVE else above_centre_left(b, m)
            if left >= d['hol_r'] + HOLAM_GAP:
                continue
            x = d['hol_r'] + HOLAM_GAP
            if x + ink[m].w <= d['ink'].xmax + 40 or m in PRE_ABOVE:
                rows.append((b, x, above_y(b)))
            else:                                      # no room beside it: centred, over the holam
                rows.append((b, above_centre_left(b, m), d['hol_top'] + STACK_GAP - (ink[m].ymin - ABOVE_REF)))
        holam_fix[m] = rows
    for m in POST_ABOVE:
        rows = []
        for b in bases:
            d = B[b]
            right = min(post_right(b, m), d['hol_l'] - HOLAM_GAP)
            if right - ink[m].w < d['ink'].xmin - 70 and not d['asc']:
                rows.append((b, d['hol_r'] + HOLAM_GAP, above_y(b)))   # a holam in the corner: the accent goes after it
            else:
                rows.append((b, right - ink[m].w, above_y(b)))
        holam_fix[m] = rows
    for m, rows in holam_fix.items():
        if rows:
            A('markClass %s <anchor %d %d> @h_%s;' % (m, r(ink[m].xmin), ABOVE_REF, m))
            A('lookup holam_attach_%s {' % m)
            for b, x, y in rows:
                A('  pos base %s <anchor %d %d> mark @h_%s;' % (b, r(x), r(y), m))
            A('} holam_attach_%s;' % m)
    A('feature mark {')
    A('  lookup holam_context {')
    A('    lookupflag UseMarkFilteringSet @UPPER;')
    for m, rows in holam_fix.items():
        if rows:
            A("    pos [%s] [%s] %s' lookup holam_attach_%s;" % (' '.join(b for b, _, _ in rows), ' '.join(HOLAMS), m, m))
    A('  } holam_context;')
    A('} mark;')

    # ── Mark to mark ──
    A('feature mkmk {')
    # the row under the letter: each next mark stands left of the one before it
    A('  lookup row_chain {')
    A('    lookupflag UseMarkFilteringSet @ROW;')
    for g in row_marks:
        A('    markClass %s <anchor %d 0> @rowNext;' % (g, r(ink[g].xmax + ROW_GAP / 2)))
    for g in row_marks:
        A('    pos mark %s <anchor %d 0> mark @rowNext;' % (g, r(ink[g].xmin - ROW_GAP / 2)))
    A('  } row_chain;')
    # yetiv / dehi: right of the vowel (right of a meteg when the letter has no vowel: the later lookup wins)
    A('  lookup pre_below_meteg {')
    A('    lookupflag UseMarkFilteringSet @PRE_METEG_SET;')
    for g in PRE_BELOW:
        A('    markClass %s <anchor %d 0> @preNextM;' % (g, r(ink[g].xmin - ROW_GAP / 2)))
    A('    pos mark %s <anchor %d 0> mark @preNextM;' % (METEG, r(ink[METEG].xmax + ROW_GAP / 2)))
    A('  } pre_below_meteg;')
    A('  lookup pre_below {')
    A('    lookupflag UseMarkFilteringSet @PRE_SET;')
    for g in PRE_BELOW:
        A('    markClass %s <anchor %d 0> @preNext;' % (g, r(ink[g].xmin - ROW_GAP / 2)))
    for g in VOWELS:
        A('    pos mark %s <anchor %d 0> mark @preNext;' % (g, r(ink[g].xmax + ROW_GAP / 2)))
    A('  } pre_below;')
    # two accents above the middle: the second stands left of the first
    A('  lookup above_chain {')
    glyph_class('ABOVE_C', above_c)
    A('    lookupflag UseMarkFilteringSet @ABOVE_C;')
    for g in above_c:
        A('    markClass %s <anchor %d %d> @aboveNext;' % (g, r(ink[g].xmax + ABOVE_ROW_GAP / 2), ABOVE_REF))
    for g in above_c:
        A('    pos mark %s <anchor %d %d> mark @aboveNext;' % (g, r(ink[g].xmin - ABOVE_ROW_GAP / 2), ABOVE_REF))
    A('  } above_chain;')
    A('} mkmk;')

    # ── A letter with a leg at its left (qof): what follows the vowel goes past the leg, not onto it ──
    legged = [b for b in bases if B[b]['left_desc']]
    if legged:
        for g in row_marks:
            A('markClass %s <anchor %d 0> @legNext;' % (g, r(ink[g].xmax)))
        A('lookup leg_attach {')
        for b in legged:
            A('  pos base %s <anchor %d 0> mark @legNext;' % (b, r(B[b]['left_desc'][0] - 14)))
        A('} leg_attach;')
        A('feature mkmk {')
        A('  lookup leg_context {')
        A('    lookupflag UseMarkFilteringSet @ROW;')
        A("    pos [%s] @ROW @ROW' lookup leg_attach;" % ' '.join(legged))
        A('  } leg_context;')
        A('} mkmk;')

    # ── Centring: move the first mark right by half of what stands after it. The second and the third
    #    mark each add their half in a lookup of their own (the shifts add up), so no table of pairs. ──
    by_w = {}
    for g in row_marks:
        by_w.setdefault(r((ink[g].w + ROW_GAP) / 2), []).append(g)
    for v in sorted(by_w):
        A('lookup row_shift_%d { pos @ROW <%d 0 0 0>; } row_shift_%d;' % (v, v, v))
    above_w = {}
    for g in above_c:
        above_w.setdefault(r((ink[g].w + ABOVE_ROW_GAP) / 2), []).append(g)
    for v in sorted(above_w):
        A('lookup above_shift_%d { pos @ABOVE_C <%d 0 0 0>; } above_shift_%d;' % (v, v, v))
    A('feature mkmk {')
    A('  lookup row_centre_second {')
    A('    lookupflag UseMarkFilteringSet @ROW;')
    for v in sorted(by_w):
        A("    pos @CENTRED @ROW' lookup row_shift_%d [%s];" % (v, ' '.join(by_w[v])))
    A('  } row_centre_second;')
    A('  lookup row_centre_third {')
    A('    lookupflag UseMarkFilteringSet @ROW;')
    for v in sorted(by_w):
        A("    pos @CENTRED @ROW' lookup row_shift_%d @ROW [%s];" % (v, ' '.join(by_w[v])))
    A('  } row_centre_third;')
    A('  lookup above_centre {')
    A('    lookupflag UseMarkFilteringSet @ABOVE_C;')
    for v in sorted(above_w):
        A("    pos @BASES @ABOVE_C' lookup above_shift_%d [%s];" % (v, ' '.join(above_w[v])))
    A('  } above_centre;')
    A('} mkmk;')

    # ── An accent at a corner sharing the letter with one above the middle (revia mugrash, pashta with an
    #    upper dot, gershayim with telisha gedola): the corner accent moves out by what the letter lacks. ──
    glyph_class('CORNER_SET', PRE_ABOVE + POST_ABOVE + above_c)
    pushes = {}                                        # (corner accent, amount) -> {'b': bases, 'g': middle accents}
    for m in PRE_ABOVE + POST_ABOVE:
        for g in above_c:
            for b in bases:
                half = ink[g].w / 2 + ABOVE_ROW_GAP
                if m in PRE_ABOVE:
                    need = B[b]['above_x'] + half - pre_left(b, m)
                else:
                    need = post_right(b, m) - (B[b]['above_x'] - half)
                if need > 0:
                    v = int(-(-need // 30) * 30) * (1 if m in PRE_ABOVE else -1)
                    pushes.setdefault((m, v), {}).setdefault(g, []).append(b)
    amounts = sorted({v for _, v in pushes} | {90, -90})
    for v in amounts:
        A('lookup corner_push_%s { pos @CORNER_SET <%d 0 0 0>; } corner_push_%s;' % (str(v).replace('-', 'm'), v, str(v).replace('-', 'm')))
    for label, fmt in (('corner_before', "    pos [%(b)s] %(m)s' lookup corner_push_%(v)s [%(g)s];"),
                       ('corner_after', "    pos [%(b)s] [%(g)s] %(m)s' lookup corner_push_%(v)s;")):
        A('feature mkmk {')
        A('  lookup %s {' % label)
        A('    lookupflag UseMarkFilteringSet @CORNER_SET;')
        for (m, v), per_g in sorted(pushes.items()):
            groups = {}                                # middle accents that push the same letters
            for g, bs in per_g.items():
                groups.setdefault(tuple(bs), []).append(g)
            for bs, gs_ in groups.items():
                A(fmt % dict(b=' '.join(bs), m=m, v=str(v).replace('-', 'm'), g=' '.join(gs_)))
        A('  } %s;' % label)
        A('} mkmk;')

    # a corner accent typed between two middle ones (rafe, geresh muqdam, revia): the pair was centred, so further out
    A('feature mkmk {')
    A('  lookup corner_between {')
    A('    lookupflag UseMarkFilteringSet @CORNER_SET;')
    A("    pos @BASES @ABOVE_C [%s]' lookup corner_push_90 @ABOVE_C;" % ' '.join(PRE_ABOVE))
    A("    pos @BASES @ABOVE_C [%s]' lookup corner_push_m90 @ABOVE_C;" % ' '.join(POST_ABOVE))
    A('  } corner_between;')
    A('} mkmk;')

    # ── An accent too wide for the room beside lamed's ascender stands over the ascender ──
    tall = {}
    for m in above_c:
        for b in bases:
            d = B[b]
            if d['asc'] and above_centre_left(b, m) < d['asc'][1] + 8:
                tall.setdefault(m, []).append((b, d['ink'].cx - ink[m].w / 2, d['ink'].ymax + STACK_GAP - (ink[m].ymin - ABOVE_REF)))
    for m, rows in tall.items():
        A('markClass %s <anchor %d %d> @t_%s;' % (m, r(ink[m].xmin), ABOVE_REF, m))
        A('lookup tall_attach_%s {' % m)
        for b, x, y in rows:
            A('  pos base %s <anchor %d %d> mark @t_%s;' % (b, r(x), r(y), m))
        A('} tall_attach_%s;' % m)
    if tall:
        A('feature mkmk {')
        A('  lookup tall_context {')
        A('    lookupflag UseMarkFilteringSet @UPPER;')
        for m, rows in tall.items():
            A("    pos [%s] %s' lookup tall_attach_%s;" % (' '.join(b for b, _, _ in rows), m, m))
        A('  } tall_context;')
        A('} mkmk;')

    A('table GDEF { GlyphClassDef @BASES, , @MARKS, ; } GDEF;')
    fea_text = '\n'.join(fea) + '\n'
    addOpenTypeFeaturesFromString(font, fea_text)

    # 4. Names, licence, metrics. The line metrics stay Frank Ruhl's, so a line does not change height.
    name = font['name']
    name.names = []
    credit = ('Copyright 2015 The Frank Ruhl Libre Project Authors (https://github.com/fontef/frankruhllibre); '
              'Copyright 2022 The Noto Project Authors (https://github.com/notofonts/hebrew). '
              'Hebrew letters and vowels: Frank Ruhl Libre. Cantillation marks: Noto Serif Hebrew. '
              'Combined and positioned for IvritSuite.')
    for nid, text in ((0, credit), (1, 'IvritSuite Taamim'), (2, 'Regular'),
                      (3, VERSION + ';IvritSuiteTaamim-Regular'), (4, 'IvritSuite Taamim'),
                      (5, 'Version ' + VERSION), (6, 'IvritSuiteTaamim-Regular'),
                      (13, 'This Font Software is licensed under the SIL Open Font License, Version 1.1. '
                           'This license is available with a FAQ at: https://openfontlicense.org'),
                      (14, 'https://openfontlicense.org')):
        name.setName(text, nid, 3, 1, 0x409)
    font['head'].fontRevision = float(VERSION)
    font['post'].formatType = 3.0                      # no glyph names in the shipped file
    font['OS/2'].ulUnicodeRange1 = 1 << 11             # Hebrew
    font['OS/2'].ulUnicodeRange2 = font['OS/2'].ulUnicodeRange3 = font['OS/2'].ulUnicodeRange4 = 0
    font['head'].created = font['head'].modified = 3849292800    # fixed: the build is byte-reproducible
    font.recalcTimestamp = False
    font.recalcBBoxes = True
    font.flavor = 'woff2'                              # a third of the size; every browser the suite supports reads it
    font.save(OUT)
    if '--fea' in sys.argv:
        sys.stdout.write(fea_text)
    print('wrote %s: %d glyphs, %d bytes' % (os.path.relpath(OUT, ROOT), len(order), os.path.getsize(OUT)))


if __name__ == '__main__':
    main()
