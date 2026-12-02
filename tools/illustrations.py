"""Generates the Domura illustration set (original artwork) as SVG files."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

OUT = os.path.join(ROOT, "public", "illustrations")
os.makedirs(OUT + "/products", exist_ok=True)

INK = "#4A2C1A"
CREAM = "#FFF6E5"
CREAM2 = "#FCEBCB"
PEACH = "#F8DDB0"
SAND = "#F3C98B"
ORANGE = "#EFA453"
DEEP = "#E58B3A"
RUST = "#D06F2C"
KHAKI = "#E4D49B"
OLIVE = "#A9A35E"
OLIVE_D = "#8C8749"
BLUSH = "#F2967A"

S = f'stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
S2 = f'stroke="{INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'


def svg(w, h, body, title):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{title}">'
        f"<title>{title}</title>{body}</svg>"
    )


def cat(x, y, s=1.0, wave=True):
    """Sitting tabby cat, origin at bottom-centre of body. Original mascot 'Domu'."""
    paw = (
        f'<path d="M-34 -64 C-58 -74 -72 -96 -74 -112" fill="none" stroke="{INK}" stroke-width="17" stroke-linecap="round"/>'
        f'<path d="M-34 -64 C-58 -74 -72 -96 -74 -112" fill="none" stroke="{ORANGE}" stroke-width="11" stroke-linecap="round"/>'
        f'<path d="M-60 -84 l-8 4 M-68 -96 l-8 2" {S2} fill="none"/>'
        f'<ellipse cx="-76" cy="-124" rx="14" ry="15" fill="{ORANGE}" {S}/>'
        f'<ellipse cx="-76" cy="-121" rx="6" ry="5" fill="{BLUSH}"/>'
        f'<circle cx="-84" cy="-131" r="2.6" fill="{BLUSH}"/><circle cx="-76" cy="-134" r="2.6" fill="{BLUSH}"/><circle cx="-68" cy="-131" r="2.6" fill="{BLUSH}"/>'
        f'<path d="M-98 -140 l-7 -6 M-100 -126 l-9 0 M-96 -112 l-7 5" {S2} fill="none"/>'
        if wave
        else ""
    )
    return f"""
<g transform="translate({x} {y}) scale({s})">
  <!-- tail -->
  <path d="M40 -8 C78 -6 86 -40 66 -58" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/>
  <path d="M40 -8 C78 -6 86 -40 66 -58" fill="none" stroke="{ORANGE}" stroke-width="9" stroke-linecap="round"/>
  <path d="M71 -30 l9 -2 M74 -44 l8 3" {S2} fill="none"/>
  <!-- body -->
  <path d="M-44 0 C-50 -40 -40 -84 0 -88 C40 -84 50 -40 44 0 Z" fill="{ORANGE}" {S}/>
  <path d="M-20 0 C-24 -30 -18 -58 0 -60 C18 -58 24 -30 20 0 Z" fill="{CREAM2}"/>
  <path d="M34 -50 l10 -4 M36 -36 l10 -2 M-34 -50 l-10 -4" {S2} fill="none"/>
  <!-- front paws -->
  <path d="M-30 0 C-30 -14 -12 -14 -12 0" fill="{ORANGE}" {S}/>
  <path d="M12 0 C12 -14 30 -14 30 0" fill="{ORANGE}" {S}/>
  <path d="M-46 0 H46" {S}/>
  <!-- head -->
  <path d="M-46 -112 L-50 -162 L-18 -142 Z" fill="{ORANGE}" {S}/>
  <path d="M46 -112 L50 -162 L18 -142 Z" fill="{ORANGE}" {S}/>
  <path d="M-43 -128 L-45 -152 L-28 -142 Z" fill="{BLUSH}" opacity=".7"/>
  <path d="M43 -128 L45 -152 L28 -142 Z" fill="{BLUSH}" opacity=".7"/>
  <ellipse cx="0" cy="-112" rx="52" ry="40" fill="{ORANGE}" {S}/>
  <path d="M-8 -150 l2 12 M0 -151 v13 M8 -150 l-2 12" {S2} fill="none"/>
  <ellipse cx="-20" cy="-112" rx="5" ry="7" fill="{INK}"/>
  <ellipse cx="20" cy="-112" rx="5" ry="7" fill="{INK}"/>
  <circle cx="-18.5" cy="-115" r="1.8" fill="{CREAM}"/>
  <circle cx="21.5" cy="-115" r="1.8" fill="{CREAM}"/>
  <ellipse cx="-33" cy="-98" rx="8" ry="5.5" fill="{BLUSH}" opacity=".8"/>
  <ellipse cx="33" cy="-98" rx="8" ry="5.5" fill="{BLUSH}" opacity=".8"/>
  <path d="M-3 -103 h6 l-3 3.5 z" fill="{INK}" {S2}/>
  <path d="M-8 -95 C-6 -90 -1 -90 0 -96 C1 -90 6 -90 8 -95" fill="none" {S2}/>
  <path d="M-46 -104 l-18 -3 M-46 -97 l-17 3 M46 -104 l18 -3 M46 -97 l17 3" stroke="{INK}" stroke-width="1.8" stroke-linecap="round"/>
  {paw}
</g>"""


def tree(x, y, s=1.0):
    return f"""<g transform="translate({x} {y}) scale({s})">
<path d="M0 0 V-34" {S}/>
<path d="M0 -30 C-20 -30 -22 -62 0 -78 C22 -62 20 -30 0 -30 Z" fill="{OLIVE}" {S}/>
<path d="M0 -36 V-62 M0 -48 l-7 -6 M0 -42 l7 -6" {S2} fill="none"/>
</g>"""


def tuft(x, y, s=1.0, c=RUST):
    return f'<g transform="translate({x} {y}) scale({s})" stroke="{c}" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M0 0 l-4 -10 M3 0 l1 -13 M6 0 l6 -9"/></g>'


def crate(x, y, w, h, face, top, label, label_size=20, rot=0):
    d = 14
    return f"""<g transform="translate({x} {y}) rotate({rot})">
<path d="M0 0 L{d} {-d} H{w + d} L{w} 0 Z" fill="{top}" {S}/>
<path d="M{w} 0 L{w + d} {-d} V{h - d} L{w} {h} Z" fill="{face}" {S} opacity="1"/>
<path d="M{w} 0 L{w + d} {-d} V{h - d} L{w} {h} Z" fill="{INK}" opacity=".12"/>
<rect x="0" y="0" width="{w}" height="{h}" fill="{face}" {S}/>
<text x="{w / 2}" y="{h / 2 + label_size * 0.36}" text-anchor="middle" font-family="'Fredoka Variable', Fredoka, 'Trebuchet MS', sans-serif" font-weight="600" font-size="{label_size}" fill="{INK}">{label}</text>
</g>"""


def windmill(x, y, s=1.0):
    return f"""<g transform="translate({x} {y}) scale({s})">
<path d="M-14 0 L-9 -46 H9 L14 0 Z" fill="{CREAM}" {S}/>
<path d="M-12 -46 L0 -60 L12 -46 Z" fill="{RUST}" {S}/>
<rect x="-4" y="-16" width="8" height="16" rx="3" fill="{INK}"/>
<rect x="-5" y="-34" width="4" height="5" fill="{INK}"/><rect x="1" y="-34" width="4" height="5" fill="{INK}"/>
<g transform="translate(0 -50)">
<path d="M0 0 L-26 -26 M0 0 L26 -26 M0 0 L26 26 M0 0 L-26 26" {S}/>
<path d="M-6 -12 L-22 -28 L-28 -22 L-12 -6 Z" fill="{RUST}" {S2}/>
<path d="M6 -12 L22 -28 L28 -22 L12 -6 Z" fill="{RUST}" {S2}/>
<circle r="3.5" fill="{INK}"/>
</g></g>"""


def cloud(x, y, s=1.0, fill=CREAM):
    return f'<g transform="translate({x} {y}) scale({s})"><path d="M0 0 C-4 -16 16 -22 22 -12 C26 -26 50 -24 50 -8 C62 -8 64 6 52 8 H2 C-10 8 -12 0 0 0 Z" fill="{fill}" opacity=".9"/></g>'


# ------------------------------------------------------------------ hero
hero = f"""
<circle cx="292" cy="78" r="30" fill="#FCE3B5"/>
{cloud(40, 70, 1.1)}{cloud(250, 120, .8)}
<path d="M0 230 C70 170 150 180 220 205 C280 225 340 190 420 200 V360 H0 Z" fill="{SAND}"/>
<path d="M0 262 C90 215 180 240 260 250 C320 258 370 232 420 240 V360 H0 Z" fill="#F2B66D"/>
{windmill(340, 222, 0.95)}
{tree(52, 252, 0.9)}{tree(80, 262, 0.7)}
<path d="M0 300 C110 270 220 292 300 286 C350 282 390 270 420 274 V360 H0 Z" fill="{ORANGE}"/>
<ellipse cx="190" cy="318" rx="96" ry="10" fill="{RUST}" opacity=".25"/>
{crate(110, 260, 150, 52, OLIVE, "#BDB777", "pesan", 22)}
{crate(124, 208, 128, 52, SAND, "#F8D9A6", "bayar", 22)}
{crate(138, 156, 104, 52, DEEP, ORANGE, "terima", 21)}
{cat(196, 156, 0.62)}
{tuft(30, 330)}{tuft(300, 322, 1.2)}{tuft(380, 340)}{tuft(260, 345, .9)}
<path d="M360 40 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5 z" fill="none" stroke="{DEEP}" stroke-width="2.5" stroke-linejoin="round"/>
"""
open(f"{OUT}/hero.svg", "w").write(svg(420, 360, hero, "Kucing Domura duduk di atas tumpukan kotak bertuliskan pesan, bayar, terima"))

# ------------------------------------------------------------------ cat waving on hill (empty states, payment)
catwave = f"""
<path d="M0 150 C60 120 110 130 160 140 C210 150 250 128 300 132 V220 H0 Z" fill="{SAND}"/>
<path d="M0 178 C80 156 170 176 230 170 C260 168 285 160 300 162 V220 H0 Z" fill="{ORANGE}" opacity=".9"/>
{cat(160, 196, 0.72)}
<g transform="translate(58 86) rotate(-18)" fill="{INK}">
<ellipse cx="0" cy="8" rx="9" ry="7.5"/><ellipse cx="-11" cy="-4" rx="4" ry="5"/><ellipse cx="-3" cy="-10" rx="4" ry="5"/><ellipse cx="6" cy="-9" rx="4" ry="5"/><ellipse cx="13" cy="-2" rx="4" ry="5"/>
</g>
{tuft(250, 188, 1.1)}{tuft(30, 200)}
"""
open(f"{OUT}/cat-wave.svg", "w").write(svg(300, 220, catwave, "Kucing Domura melambai"))

# ------------------------------------------------------------------ calendar card art
cal = f"""
<ellipse cx="150" cy="168" rx="104" ry="12" fill="{KHAKI}"/>
{tuft(62, 166)}{tuft(230, 168, 1.1)}
<path d="M86 152 L72 64 L92 60 Z" fill="{RUST}" {S}/>
<rect x="92" y="54" width="132" height="104" rx="8" fill="{CREAM}" {S}/>
<path d="M92 54 h132 v26 h-132 z" fill="{DEEP}" {S}/>
<g fill="{CREAM}" {S2}>{''.join(f'<path d="M{110 + i * 20} 46 c-6 0 -8 10 0 14 c8 -4 6 -14 0 -14"/>' for i in range(6))}</g>
<circle cx="158" cy="118" r="22" fill="{KHAKI}" {S}/>
<path d="M147 118 l8 8 l15 -16" fill="none" {S}/>
<g transform="translate(232 52) rotate(38)">
<rect x="0" y="0" width="16" height="78" rx="3" fill="{ORANGE}" {S}/>
<path d="M0 78 l8 18 l8 -18 z" fill="{PEACH}" {S}/>
<path d="M5 89 l3 7 l3 -7 z" fill="{INK}"/>
<rect x="0" y="-12" width="16" height="12" rx="3" fill="{BLUSH}" {S}/>
</g>
"""
open(f"{OUT}/calendar.svg", "w").write(svg(300, 190, cal, "Kalender dengan tanda centang dan pensil"))

# ------------------------------------------------------------------ doodles (stroke only)
open(f"{OUT}/doodle-cloud.svg", "w").write(svg(120, 70, f'<path d="M14 52 C2 52 2 34 16 32 C14 16 34 10 42 22 C46 6 74 4 78 22 C92 14 108 28 98 40 C112 44 108 60 94 58 Z" fill="none" stroke="{DEEP}" stroke-width="3.5" stroke-linejoin="round"/>', ""))
open(f"{OUT}/doodle-sparkle.svg", "w").write(svg(60, 60, f'<path d="M30 4 C32 22 38 28 56 30 C38 32 32 38 30 56 C28 38 22 32 4 30 C22 28 28 22 30 4 Z" fill="none" stroke="{DEEP}" stroke-width="3" stroke-linejoin="round"/>', ""))
open(f"{OUT}/doodle-flower.svg", "w").write(svg(90, 90, f'<g fill="none" stroke="{DEEP}" stroke-width="3.5" stroke-linejoin="round"><path d="M45 34 C30 8 60 8 45 34 Z M56 40 C80 24 84 54 56 50 Z M52 58 C66 84 36 86 44 60 Z M36 56 C8 66 6 38 34 44 Z M34 40 C18 18 46 12 42 36 Z" transform="rotate(8 45 45)"/><circle cx="45" cy="46" r="7"/></g>', ""))

# ------------------------------------------------------------------ products (sample catalogue)
def product(name, art, bg):
    body = f'<rect width="400" height="400" fill="{bg}"/>' \
        f'<path d="M0 312 C90 292 200 300 260 306 C320 312 360 300 400 302 V400 H0 Z" fill="{INK}" opacity=".06"/>' \
        f'<ellipse cx="200" cy="330" rx="120" ry="14" fill="{INK}" opacity=".12"/>' + art
    open(f"{OUT}/products/{name}.svg", "w").write(svg(400, 400, body, name))

# tote bag
product("tote-kucing", f"""
<path d="M150 132 C150 60 250 60 250 132" fill="none" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>
<path d="M150 132 C150 60 250 60 250 132" fill="none" stroke="{KHAKI}" stroke-width="8" stroke-linecap="round"/>
<path d="M110 124 H290 L304 326 H96 Z" fill="{CREAM}" {S}/>
<path d="M110 124 H290 L292 148 H108 Z" fill="{KHAKI}" {S}/>
{cat(200, 300, 0.62, wave=False)}
""", PEACH)

# mug
product("mug-senja", f"""
<path d="M262 170 C318 170 318 262 258 262" fill="none" stroke="{INK}" stroke-width="18" stroke-linecap="round"/>
<path d="M262 170 C318 170 318 262 258 262" fill="none" stroke="{DEEP}" stroke-width="11" stroke-linecap="round"/>
<path d="M120 128 H272 V292 C272 316 252 328 228 328 H164 C140 328 120 316 120 292 Z" fill="{DEEP}" {S}/>
<path d="M120 204 C160 186 200 224 272 196 V292 C272 316 252 328 228 328 H164 C140 328 120 316 120 292 Z" fill="{RUST}"/>
<path d="M120 204 C160 186 200 224 272 196" fill="none" {S}/>
<ellipse cx="196" cy="128" rx="76" ry="14" fill="#7A4526" {S}/>
<circle cx="168" cy="164" r="16" fill="#FCE3B5"/>
<path d="M150 92 c-10 -14 10 -22 0 -38 M196 96 c-10 -14 10 -22 0 -38 M242 92 c-10 -14 10 -22 0 -38" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
<path d="M120 128 H272 V292 C272 316 252 328 228 328 H164 C140 328 120 316 120 292 Z" fill="none" {S}/>
""", CREAM2)

# notebook
product("jurnal-ladang", f"""
<g transform="rotate(-6 200 220)">
<rect x="112" y="92" width="190" height="236" rx="10" fill="{OLIVE}" {S}/>
<rect x="112" y="92" width="30" height="236" rx="6" fill="{OLIVE_D}" {S}/>
<rect x="166" y="132" width="110" height="58" rx="6" fill="{CREAM}" {S}/>
<path d="M180 152 h82 M180 170 h56" {S2}/>
<path d="M166 236 C200 210 230 250 276 224 V300 H166 Z" fill="{SAND}" {S2}/>
<circle cx="248" cy="216" r="10" fill="#FCE3B5" {S2}/>
<path d="M270 92 V146 l-10 -9 l-10 9 V92" fill="{RUST}" {S2}/>
</g>
""", "#F6E7C2")

# enamel pin set
def pin(x, y, inner, rot=0, fill=CREAM):
    return f'<g transform="translate({x} {y}) rotate({rot})"><circle r="46" fill="#E7B45E" {S}/><circle r="38" fill="{fill}" {S2}/>{inner}</g>'

product("pin-set-ladang", f"""
<rect x="70" y="84" width="260" height="236" rx="16" fill="{CREAM}" {S}/>
<circle cx="200" cy="104" r="8" fill="{PEACH}" {S2}/>
{pin(140, 170, f'<path d="M-22 14 C-10 -6 10 -6 22 14 Z" fill="{SAND}"/><circle cx="8" cy="-10" r="9" fill="{DEEP}"/>', -8)}
{pin(260, 170, f'<path d="M0 -24 l7 16 17 2 -13 12 4 17 -15 -9 -15 9 4 -17 -13 -12 17 -2 z" fill="{DEEP}" {S2}/>', 6, "#FCE3B5")}
{pin(200, 258, f'<g transform="scale(.42) translate(0 70)">{cat(0, 0, 1, wave=False)}</g>', 0, PEACH)}
""", KHAKI)

# t-shirt
product("kaos-panen", f"""
<path d="M150 96 L104 116 L70 176 L112 196 L128 166 V322 H272 V166 L288 196 L330 176 L296 116 L250 96 C240 120 160 120 150 96 Z" fill="{CREAM}" {S}/>
<path d="M150 96 C160 116 240 116 250 96" fill="none" {S}/>
<g transform="translate(200 236)">
<circle cx="0" cy="-22" r="30" fill="#FCE3B5"/>
<path d="M-44 10 C-24 -14 -4 -8 6 2 C16 -10 32 -14 44 10 Z" fill="{ORANGE}" {S2}/>
<path d="M-46 10 H46" {S2}/>
<text x="0" y="40" text-anchor="middle" font-family="'Fredoka Variable', Fredoka, 'Trebuchet MS', sans-serif" font-weight="600" font-size="20" fill="{INK}">panen raya</text>
</g>
""", "#F7D7A8")

# plush keychain
product("gantungan-domu", f"""
<circle cx="200" cy="74" r="20" fill="none" stroke="#C9A16A" stroke-width="7"/>
<path d="M200 94 V128" stroke="#C9A16A" stroke-width="5" stroke-dasharray="6 5"/>
{cat(200, 318, 1.05, wave=False)}
""", "#FBE2C4")



# Inline copy of the hero so its labels use the page's Fredoka font.
import json
hero_svg = open(f"{OUT}/hero.svg").read()
tsx = (
    "// Generated from public/illustrations/hero.svg by the illustration script. Do not edit by hand.\n"
    "export function HeroArt({ className }: { className?: string }) {\n"
    f"  return <div className={{className}} dangerouslySetInnerHTML={{{{ __html: {json.dumps(hero_svg)} }}}} />;\n"
    "}\n"
)
open(os.path.join(ROOT, "src", "components", "hero-art.tsx"), "w").write(tsx)
