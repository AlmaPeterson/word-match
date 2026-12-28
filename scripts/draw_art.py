"""Draws our own pictures. Run: python3 scripts/draw_art.py (then npm run build)."""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'public' / 'art'
INK = '#222'
S = f'stroke="{INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'

def c(x, y, r, f): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {S}/>'
def e(x, y, a, b, f, t=0): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" transform="rotate({t} {x} {y})" {S}/>'
def p(d, f): return f'<path d="{d}" fill="{f}" {S}/>'
def ln(d, w=3, col=INK): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def flat(s): return s.replace(S, '')  # the same shape with no outline
def join(*parts): return ''.join(parts) + ''.join(flat(x) for x in parts)  # one outline around all
def tube(d, w, f): return ln(d, w + 6) + ln(d, w, f)
def eye(x, y, r=4): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/><circle cx="{x + r * .35:.1f}" cy="{y - r * .35:.1f}" r="{r * .35:.1f}" fill="#fff"/>'
def eyes(y, gap, r=4): return eye(50 - gap, y, r) + eye(50 + gap, y, r)
def dot(x, y, r=2): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/>'
def smile(y, w=8): return ln(f'M50 {y}v5M{50 - w} {y + 4}Q{50 - w / 2} {y + 11} 50 {y + 5}Q{50 + w / 2} {y + 11} {50 + w} {y + 4}', 2.5)
def whiskers(y): return ln(f'M24 {y}L6 {y - 4}M24 {y + 6}L7 {y + 9}M76 {y}L94 {y - 4}M76 {y + 6}L93 {y + 9}', 2)
def mirror(s): return s + f'<g transform="translate(100 0) scale(-1 1)">{s}</g>'
def clip(shape, inside): return f'<clipPath id="k">{flat(shape)}</clipPath><g clip-path="url(#k)">{inside}</g>'

A = {}
A['cat'] = mirror(p('M20 48L18 10L46 28Z', '#f59e42') + p('M26 34L25 21L36 29Z', '#f9b7c0')) + e(50, 56, 36, 32, '#f59e42') + ln('M50 26v11M40 28v8M60 28v8', 3.5, '#b9621a') + eyes(52, 15, 5) + p('M45 62h10l-5 6z', '#f07c8c') + smile(68) + whiskers(63)
A['dog'] = e(50, 50, 30, 34, '#e3b272') + mirror(e(19, 46, 11, 26, '#8a5a2b', 14)) + eyes(44, 12, 4.5) + p('M44 74Q44 92 50 92Q56 92 56 74Z', '#f07c8c') + e(50, 66, 18, 13, '#fff') + e(50, 58, 7, 5, INK) + smile(63)
A['pig'] = mirror(p('M22 38Q14 20 20 12Q36 14 44 26Z', '#f58fae')) + c(50, 54, 36, '#fbb4c8') + eyes(44, 16, 4.5) + e(50, 61, 16, 12, '#f58fae') + e(44, 61, 2.5, 4, INK) + e(56, 61, 2.5, 4, INK) + ln('M40 80Q50 87 60 80', 2.5)
A['cow'] = mirror(p('M34 24Q18 22 20 6Q30 14 42 16Z', '#f3e3bd') + e(14, 36, 13, 7, '#fff', 18)) + e(50, 46, 28, 34, '#fff') + clip(e(50, 46, 28, 34, ''), f'<ellipse cx="68" cy="36" rx="16" ry="20" fill="{INK}"/><ellipse cx="28" cy="18" rx="12" ry="12" fill="{INK}"/>') + '<circle cx="62" cy="42" r="7" fill="#fff"/>' + eyes(42, 12, 4.5) + e(50, 74, 25, 17, '#fbb4c8') + e(41, 71, 3, 4, INK) + e(59, 71, 3, 4, INK) + ln('M42 82Q50 87 58 82', 2.5)
A['duck'] = p('M80 32Q98 32 97 40Q88 46 78 42Z', '#f58a1f') + join(p('M12 48Q20 58 36 54Q56 50 60 40L78 50Q86 88 46 88Q10 86 12 48Z', '#fbd434'), c(68, 32, 18, '#fbd434')) + p('M30 64Q44 58 60 64Q56 80 42 78Q32 76 30 64Z', '#f2b91d') + eye(73, 28, 4)
A['fish'] = p('M34 52L6 28Q12 52 6 76Z', '#f2711c') + p('M44 30Q56 10 70 30Z', '#f2711c') + e(58, 52, 34, 26, '#fb9a3c') + clip(e(58, 52, 34, 26, ''), ln('M44 24Q54 52 44 80M58 24Q68 52 58 80', 6, '#fff')) + e(58, 52, 34, 26, 'none') + p('M50 58Q40 66 46 74Q56 72 58 62Z', '#f2711c') + eye(78, 45, 4.5) + ln('M82 62Q86 62 89 59', 2.5)
HORSE = 'M28 96Q26 62 38 38L36 12L50 24Q62 26 68 36L90 64Q95 74 86 80Q78 84 70 76L58 70Q60 84 70 96Z'
A['horse'] = p('M44 22Q32 8 22 20Q10 40 12 66Q10 84 8 96H32Q30 62 42 36Z', '#4a2c14') + p(HORSE, '#b87333') + p('M44 24Q58 20 62 34Q52 36 46 34Z', '#4a2c14') + eye(62, 44, 4.5) + dot(84, 69, 2.5) + ln('M72 74Q78 76 83 75', 2.5)
A['bear'] = mirror(c(22, 24, 13, '#8a5a2b') + c(22, 24, 6, '#d9a873')) + c(50, 54, 37, '#8a5a2b') + eyes(46, 15, 4.5) + e(50, 66, 18, 15, '#e6c39a') + e(50, 59, 7, 5, INK) + smile(64)
A['frog'] = join(e(50, 62, 42, 28, '#6cc04a'), c(27, 34, 15, '#6cc04a'), c(73, 34, 15, '#6cc04a')) + mirror(c(27, 33, 9, '#fff') + eye(28, 33, 5)) + dot(45, 56) + dot(55, 56) + ln('M20 66Q50 90 80 66', 3)
A['lion'] = join(*[c(round(50 + 31 * math.cos(i * math.pi / 6), 1), round(50 + 31 * math.sin(i * math.pi / 6), 1), 14, '#c8651b') for i in range(12)]) + mirror(c(29, 28, 8, '#f8c14f')) + c(50, 52, 28, '#f8c14f') + eyes(47, 11, 4) + e(50, 64, 13, 9, '#fdeac0') + p('M44 56h12l-6 7z', '#7a3b12') + smile(63, 7)
A['mouse'] = mirror(c(23, 30, 19, '#b9bec6') + c(23, 30, 11, '#f9b7c0')) + p('M18 56Q20 30 50 30Q80 30 82 56Q78 84 50 92Q22 84 18 56Z', '#b9bec6') + eyes(54, 14, 4.5) + c(50, 74, 5, '#f07c8c') + ln('M50 79v4', 2.5) + whiskers(70)
A['rabbit'] = mirror(e(35, 26, 10, 24, '#f4f4f6', -8) + flat(e(35, 27, 4.5, 16, '#f9b7c0', -8))) + e(50, 66, 31, 28, '#f4f4f6') + eyes(60, 13, 4.5) + p('M45 69h10l-5 6z', '#f07c8c') + p('M45 79h10v9h-10z', '#fff') + ln('M50 80v8', 2) + ln('M40 77Q45 83 50 76Q55 83 60 77', 2.5) + whiskers(72)

A['elephant'] = mirror(e(19, 42, 17, 28, '#9aa3ad', 8) + flat(e(20, 43, 10, 19, '#f3b7bf', 8))) + mirror(p('M36 62Q30 78 24 80Q36 84 42 68Z', '#fff')) + join(e(50, 38, 27, 30, '#aab3bd'), p('M38 52Q42 74 38 88Q38 97 50 97Q60 96 58 88Q58 72 62 52Z', '#aab3bd')) + ln('M43 66H57M43 74H57M43 82H56', 2) + eyes(40, 14, 4)
SPOT = '#b5651d'
A['giraffe'] = mirror(ln('M42 20L38 8', 4) + c(38, 7, 4, '#7a4a1c') + e(24, 28, 11, 5.5, '#f7cf5b', 18)) + p('M40 48L34 98H68L60 48Z', '#f7cf5b') + clip(p('M40 48L34 98H68L60 48Z', ''), ''.join(flat(e(x, y, a, b, SPOT, t)) for x, y, a, b, t in [(42, 72, 5, 6, 10), (57, 70, 5, 6, -15), (49, 82, 5, 5, 0), (39, 91, 5, 6, 0), (61, 88, 6, 7, 10), (50, 97, 5, 5, 0)])) + e(50, 34, 18, 20, '#f7cf5b') + flat(e(41, 21, 4, 3.5, SPOT)) + flat(e(58, 20, 4.5, 3.5, SPOT)) + e(50, 50, 15, 11, '#fdeac0') + eyes(33, 10, 4) + dot(45, 47) + dot(55, 47) + ln('M43 54Q50 59 57 54', 2.5)
K = '#c98546'
A['kangaroo'] = join(p('M38 60Q30 80 4 84Q2 92 10 93Q34 94 52 78Z', K), e(48, 62, 17, 24, K, 14), p('M46 46L58 18L72 28L62 56Z', K), e(70, 25, 15, 9, K, 14), e(48, 79, 14, 12, K), p('M44 86H72Q80 88 78 94H46Z', K)) + e(57, 9, 4.5, 11, K, -14) + e(66, 8, 4.5, 11, K, 6) + tube('M62 46L76 52L78 48', 5, K) + e(63, 55, 3, 8, K, -20) + c(65, 59, 7, '#dba268') + eye(67, 58, 2) + p('M50 62Q62 70 72 62Q74 80 60 82Q50 80 50 62Z', '#e8bd8c') + eye(70, 22, 3) + dot(84, 27, 2.5)
A['kangaroo'] = f'<g transform="translate(4 7) scale(.92)">{A["kangaroo"]}</g>'  # room for the ears
G = '#55a63a'
A['crocodile'] = ''.join(p(f'M{x} 46l5 -9l5 9z', '#3c7d28') for x in (16, 26, 36, 46)) + p('M56 62L94 72Q96 78 88 78H56Z', G) + ''.join(p(f'M{x} {y}l3 -7l4 8z', '#fff') for x, y in ((66, 67), (75, 69), (84, 71))) + join(p('M22 46Q4 48 2 80Q12 74 24 72Z', G), e(38, 59, 27, 15, G), p('M50 46Q66 42 74 48L95 52Q99 58 94 62L58 62Z', G), c(62, 43, 7, G), p('M22 66h12v18h-14z', G), p('M46 66h12v18h-14z', G)) + ''.join(p(f'M{x} {y}l4 7l4 -7z', '#fff') for x, y in ((70, 62), (79, 62), (88, 62))) + eye(63, 42, 3.5) + dot(92, 55, 2)
O = '#a764c9'
A['octopus'] = ''.join(tube(d, 7, O) for d in ('M36 54Q24 58 14 50Q6 44 10 36', 'M64 54Q76 58 86 50Q94 44 90 36', 'M36 58Q26 74 12 70Q6 68 6 62', 'M64 58Q74 74 88 70Q94 68 94 62', 'M42 60Q40 84 26 88Q18 90 16 84', 'M58 60Q60 84 74 88Q82 90 84 84', 'M47 60Q50 82 42 94', 'M53 60Q50 82 58 94')) + e(50, 36, 26, 29, O) + flat(e(50, 57, 17, 8, O)) + eyes(38, 10, 5) + ln('M42 50Q50 57 58 50', 2.5) + ''.join(flat(c(x, y, 3, '#c795e0')) for x, y in ((38, 18), (47, 14), (60, 19)))
A['dolphin'] = p('M44 32Q44 16 34 10Q58 10 66 30Z', '#4c8fc4') + p('M20 66Q4 62 2 72Q8 80 18 78Q20 92 32 92Q36 78 26 68Z', '#4c8fc4') + p('M16 74Q20 28 60 26Q80 26 86 42Q94 43 98 49Q92 56 80 55Q60 68 40 62Q30 64 26 76Z', '#5ba7dd') + p('M86 48Q92 49 97 49Q91 55 80 55Q60 68 40 62Q62 60 72 50Z', '#e6f3fb') + p('M54 58Q52 76 42 80Q42 66 44 58Z', '#4c8fc4') + eye(76, 40, 3.5)
def spikes():
    pts = []
    for i in range(25):
        a = math.radians(176 + i * 7.6)
        r = 45 if i % 2 else 35
        pts.append(f'{46 + r * math.cos(a):.0f} {66 + r * math.sin(a) * 1.15:.0f}')
    return 'M' + 'L'.join(pts) + 'L78 82H14Z'
A['hedgehog'] = p(spikes(), '#7a5230') + ln('M26 58l4 -9M40 46l3 -9M42 64l4 -9M56 50l3 -9M28 74l4 -8', 2.5) + e(34, 86, 8, 5, '#f0cfa0') + e(64, 86, 8, 5, '#f0cfa0') + p('M62 48Q82 50 95 68Q94 78 76 82H58Q52 64 62 48Z', '#f0cfa0') + c(62, 52, 6, '#f0cfa0') + eye(77, 62, 4) + c(94, 68, 4, INK) + ln('M80 75Q86 75 88 72', 2.5)
Q = '#c4672a'
A['squirrel'] = p('M46 90Q4 92 8 48Q10 12 36 10Q56 12 50 30Q38 28 38 46Q40 62 50 72Z', '#d98343') + p('M58 26L56 8L68 20Z', Q) + p('M70 22L76 8L80 26Z', Q) + join(e(58, 70, 18, 23, Q), c(68, 36, 17, Q)) + flat(e(66, 70, 9, 16, '#fbe3c3')) + e(56, 93, 14, 5, Q) + e(82, 65, 7, 9, '#b98142') + p('M73 60Q82 50 91 60Z', '#6d4320') + tube('M62 60L74 66', 6, Q) + eye(72, 33, 4) + c(85, 39, 3, INK) + ln('M76 45Q80 46 83 43', 2.5)
D = '#4b4f57'
A['gorilla'] = p('M4 98Q4 66 34 62H66Q96 66 96 98Z', D) + mirror(e(21, 42, 6, 9, '#8b8f97')) + p('M24 46Q22 6 50 5Q78 6 76 46Q76 78 50 80Q24 78 24 46Z', D) + p('M50 34Q40 24 31 32Q26 40 33 50Q26 72 50 74Q74 72 67 50Q74 40 69 32Q60 24 50 34Z', '#a5a9b1') + eyes(42, 10, 4) + ln('M31 33Q40 28 48 35M69 33Q60 28 52 35', 4) + e(45, 54, 3, 2.5, INK) + e(55, 54, 3, 2.5, INK) + ln('M38 64Q50 70 62 64', 2.5)
A['zebra'] = p('M44 22Q32 8 22 20Q12 40 14 66Q12 84 10 96H32Q30 62 42 36Z', INK) + ln('M22 28l10 5M17 44l14 4M15 60l14 3M13 76l15 2', 4, '#fff') + p(HORSE, '#fff') + clip(p(HORSE, ''), ln('M30 58Q42 54 50 60M27 70Q42 66 56 74M27 83Q42 78 60 86M34 46Q42 42 46 48M48 22Q50 32 44 38M56 22Q58 28 54 34M66 56L78 44M72 64L84 52', 5)) + f'<path d="M76 72L92 60L100 80L80 90Z" fill="{INK}" clip-path="url(#k)"/>' + p(HORSE, 'none') + eye(61, 44, 4.5)
P = '#fa8fb1'
A['flamingo'] = ln('M46 62V96H54M56 62L68 74L50 80', 3.5, '#d9567f') + p('M20 44Q8 48 4 58Q18 62 30 58Z', '#e8658f') + e(46, 50, 27, 16, P, -8) + p('M26 50Q42 40 58 50Q48 62 34 60Z', '#e8658f') + tube('M66 46Q84 40 76 28Q66 20 70 12', 7, P) + p('M80 10Q94 12 92 28Q86 30 84 22L76 20Z', '#fdeac0') + p('M92 20Q93 27 90 31Q85 28 85 23Z', INK) + c(74, 13, 9, P) + eye(76, 11, 2.5)
R = '#9aa3ad'
A['rhinoceros'] = p('M94 58Q99 44 95 28Q84 38 80 52Z', '#f3ead3') + p('M80 52Q82 44 78 38Q72 44 72 50Z', '#f3ead3') + ln('M8 46Q2 54 5 64', 4) + join(e(38, 50, 32, 22, R), p('M56 34Q72 38 82 48Q96 54 95 66Q92 76 78 74Q64 72 56 64Z', R), p('M14 60h15v28H14z', R), p('M46 62h15v26H46z', R)) + ln('M54 36Q48 50 56 64M22 34Q16 48 22 62', 2.5) + p('M60 38Q56 22 66 24Q72 30 70 40Z', R) + eye(75, 54, 3.5) + dot(90, 62, 2) + ln('M80 69Q86 70 90 68', 2.5)
A['butterfly'] = ln('M50 26Q46 12 36 8M50 26Q54 12 64 8', 3) + mirror(p('M48 46Q36 12 14 14Q0 22 8 44Q16 58 48 52Z', '#f58a1f') + p('M48 52Q20 56 18 74Q22 92 36 88Q48 78 48 52Z', '#fbd434') + c(22, 32, 7, '#fbd434') + c(33, 72, 5, '#f58a1f')) + e(50, 52, 5, 26, INK) + c(50, 26, 6, INK)
T = '#7cc04f'
A['turtle'] = p('M16 70L2 76L16 80Z', T) + e(28, 80, 9, 9, T) + e(64, 80, 9, 9, T) + p('M70 68Q78 40 90 42Q100 46 96 58Q90 64 84 76Z', T) + p('M12 72Q14 26 46 26Q78 28 80 72Z', '#8a6a35') + p('M36 40H56L62 54L46 64L30 54Z', '#b8934f') + ln('M36 40L30 29M56 40L62 30M62 54L78 58M30 54L14 58M46 64V72', 2.5) + p('M8 70H84Q86 78 78 78H14Q6 78 8 70Z', '#b8934f') + eye(90, 50, 3.5) + ln('M88 58Q92 59 95 56', 2.5)


# ---- superheroes: our own simple cartoons, not copied from any picture ----
SK, BL = '#f3c9a0', '#25262c'
H = {}
def shoulders(f): return p('M8 98Q10 76 38 73H62Q90 76 92 98Z', f)
def star(x, y, r, f, outline=True):
    pts = ' '.join(f'{x + (r if i % 2 == 0 else r * .42) * math.sin(math.pi * i / 5):.1f},{y - (r if i % 2 == 0 else r * .42) * math.cos(math.pi * i / 5):.1f}' for i in range(10))
    return f'<polygon points="{pts}" fill="{f}" {S if outline else ""}/>'
def grin(y, w=7): return ln(f'M{50 - w} {y}Q50 {y + 5} {50 + w} {y}', 2.5)
MASK = 'M23 40Q38 33 50 40Q62 33 77 40Q76 55 61 54Q54 54 50 48Q46 54 39 54Q24 55 23 40Z'
RED, GOLD = '#d32f2f', '#f6c337'
H['iron-man'] = mirror(c(24, 50, 7, '#a61f1f')) + p('M25 30Q28 7 50 7Q72 7 75 30L77 62Q71 91 50 93Q29 91 23 62Z', RED) + p('M34 36Q42 32 44 21H56Q58 32 66 36L69 62L61 84H39L31 62Z', GOLD) + mirror(p('M35 50L47 53V59H37Z', '#d8fbff')) + ln('M42 74H58M39 84L42 74M61 84L58 74', 2.5)
W = e(50, 50, 34, 43, RED)
H['spider-man'] = W + clip(W, ln(''.join(f'M50 54L{50 + 70 * math.cos(a * math.pi / 6):.0f} {54 + 70 * math.sin(a * math.pi / 6):.0f}' for a in range(12)) + ''.join('M' + 'L'.join(f'{50 + r * math.cos(a * math.pi / 6):.0f} {54 + r * math.sin(a * math.pi / 6):.0f}' for a in range(13)) for r in (10, 21, 32, 43)), 1.6)) + e(50, 50, 34, 43, 'none') + mirror(ln('M46 57Q41 36 20 36Q19 57 36 64Q46 65 46 57Z', 7) + p('M46 57Q41 36 20 36Q19 57 36 64Q46 65 46 57Z', '#fff'))
H['batman'] = p('M23 50L19 4L36 20Q50 14 64 20L81 4L77 50L78 72Q70 92 50 95Q30 92 22 72Z', '#434957') + p('M31 66Q40 60 45 63L50 56L55 63Q60 60 69 66Q68 89 50 91Q32 89 31 66Z', SK) + mirror(p('M29 45L46 52Q40 59 32 55Z', '#fff')) + ln('M42 79H58', 3)
H['superman'] = p('M2 98Q4 68 34 68H66Q96 68 98 98Z', RED) + p('M18 98Q22 76 40 73H60Q78 76 82 98Z', '#2f6fd0') + e(50, 43, 22, 28, SK) + p('M27 44Q18 8 50 8Q82 8 73 44Q72 30 62 25Q46 31 36 25Q28 32 27 44Z', BL) + ln('M52 26Q43 34 51 37Q57 36 53 31', 3) + eyes(45, 9, 3.5) + grin(57) + p('M37 78H63L68 84L50 99L32 84Z', GOLD) + ln('M56 82Q47 79 46 84Q54 86 54 89Q50 93 45 90', 3, RED)
GR = '#5fb346'
H['hulk'] = shoulders(GR) + p('M23 26Q50 10 77 26L79 58Q76 86 50 88Q24 86 21 58Z', GR) + p('M21 40Q14 7 50 5Q86 7 79 40L70 26L62 35L54 25L46 35L38 26L30 36Z', BL) + ln('M29 43L46 49M71 43L54 49', 5) + eyes(54, 12, 4) + ln('M46 62Q50 65 54 62', 2.5) + p('M35 70Q50 66 65 70V79Q50 83 35 79Z', '#fff') + ln('M43 69V81M50 68V81M57 69V81', 2)
CB = '#2f62b5'
H['captain-america'] = shoulders(CB) + e(50, 38, 24, 31, SK) + p('M25 48Q18 5 50 5Q82 5 75 48Q70 53 62 51L50 47L38 51Q30 53 25 48Z', CB) + ln('M43 27L50 11L57 27M46 21H54', 4, '#fff') + mirror(e(39, 41, 7, 5, '#fff') + dot(40, 41, 3)) + grin(57, 6) + c(50, 81, 18, RED) + c(50, 81, 13, '#fff') + c(50, 81, 9, CB) + star(50, 81.5, 7, '#fff', False)
H['thor'] = p('M22 40Q22 14 50 14Q78 14 78 40L84 86H16Z', '#f3cf57') + shoulders('#5d6b7e') + e(50, 47, 21, 27, SK) + p('M29 52Q36 64 50 58Q64 64 71 52Q72 80 50 83Q28 80 29 52Z', '#d9a62e') + ln('M44 66Q50 70 56 66', 3) + p('M27 38Q26 8 50 8Q74 8 73 38Q50 27 27 38Z', '#c3cad3') + mirror(p('M28 34Q8 30 5 2Q18 14 31 18Z', '#fff')) + eyes(45, 9, 3.5) + p('M79 70h7v28h-7z', '#8a5a2b') + p('M67 54h31v19H67z', '#9aa3ad')
H['wonder-woman'] = p('M14 94Q12 8 50 7Q88 8 86 94Q68 86 50 86Q32 86 14 94Z', BL) + p('M22 98Q24 80 42 76H58Q76 80 78 98Z', SK) + p('M30 98L33 84Q42 91 50 85Q58 91 67 84L70 98Z', RED) + ln('M34 86Q42 92 50 86Q58 92 66 86', 3.5, GOLD) + e(50, 47, 22, 29, SK) + p('M28 44Q28 16 50 16Q72 16 72 44Q64 26 50 26Q36 26 28 44Z', BL) + p('M28 34Q50 24 72 34L71 41Q58 37 50 46Q42 37 29 41Z', GOLD) + star(50, 35.5, 5, RED, False) + eyes(52, 9, 3.5) + mirror(ln('M37 50L33 47', 2)) + p('M44 64Q50 61 56 64Q50 69 44 64Z', '#d9363e')
BOLT = 'M52 84L45 93H50L48 99L56 90H51Z'
H['flash'] = shoulders(RED) + p('M24 48Q18 6 50 6Q82 6 76 48Q76 84 50 86Q24 84 24 48Z', RED) + p('M33 58Q42 62 46 53L50 57L54 53Q58 62 67 58Q66 80 50 82Q34 80 33 58Z', SK) + mirror(e(38, 43, 8, 5.5, '#fff') + dot(39, 43, 3) + p('M28 50L10 42L15 38L2 20L25 33L20 37L31 43Z', GOLD)) + grin(70) + c(50, 91, 9, '#fff') + flat(p(BOLT, '#e8a800'))
H['black-panther'] = p('M8 98Q10 80 38 77H62Q90 80 92 98Z', '#33353f') + p('M24 40L21 8L38 18Q50 14 62 18L79 8L76 40Q82 68 50 90Q18 68 24 40Z', '#33353f') + mirror(p('M29 42L46 51Q38 57 31 51Z', '#fff') + ln('M44 22L47 40M32 26L41 40M30 60L44 64M34 68L45 69', 2.5, '#b9bfca')) + p('M45 61h10l-5 6z', '#b9bfca') + ''.join(p(f'M{x} {y}h9l-4.5 9z', '#d5dae2') for x, y in ((22, 83), (34, 86), (46, 87), (58, 86), (70, 83)))
H['robin'] = p('M4 98Q6 72 36 70H64Q94 72 96 98Z', GOLD) + p('M24 98L34 74H66L76 98Z', RED) + e(50, 45, 23, 29, SK) + p('M26 42Q14 16 32 12L36 5L46 9L56 3L62 10L74 10Q86 20 74 42Q72 30 64 25L56 31L50 24L42 31L36 25Q28 32 26 42Z', BL) + p(MASK, BL) + mirror(p('M33 43Q40 41 45 46Q38 51 33 43Z', '#fff')) + grin(61) + c(60, 88, 7, BL) + ln('M58 92V84.500H61Q63 86 61 88H58M60 88L63 92', 1.8, GOLD)
LG = '#2fa84f'
H['green-lantern'] = shoulders(BL) + p('M30 98L36 74H64L70 98Z', LG) + e(50, 45, 23, 29, SK) + p('M26 42Q18 8 50 8Q82 8 74 42Q72 28 64 24Q50 22 38 26Q28 30 26 42Z', '#7a4a1c') + p(MASK, LG) + mirror(p('M33 43Q40 41 45 46Q38 51 33 43Z', '#fff')) + grin(61) + c(50, 88, 9, '#fff') + ln('M44 82.500H56M44 93.500H56', 2.5, LG) + f'<circle cx="50" cy="88" r="3.6" fill="none" stroke="{LG}" stroke-width="2.5"/>'

# ---- Bible stories, opposites and counting ----
M = {}
def small(name, x, y, k): return f'<g transform="translate({x} {y}) scale({k})">{A[name]}</g>'
M['ark'] = small('giraffe', 2, 14, .5) + small('elephant', 58, 26, .4) + p('M36 40h28v26H36z', '#e3b272') + p('M30 42L50 24L70 42Z', '#a4442f') + p('M45 50h10v10h-10z', '#7a4a1c') + p('M3 60H97Q92 90 72 90H28Q8 90 3 60Z', '#a86a32') + ln('M8 70H92M14 80H86', 2) + tube('M4 92Q12 84 20 92T36 92T52 92T68 92T84 92T96 90', 4, '#5ba7dd')
M['manger'] = star(50, 14, 12, GOLD) + ln('M24 62L14 96M76 62L86 96M22 96L34 78M78 96L66 78', 6, '#7a4a1c') + ''.join(ln(f'M{x} 58L{x + d} 42', 3.5, '#e5b93c') for x, d in ((18, -6), (26, -2), (36, -4), (62, 4), (72, 2), (82, 6))) + p('M34 58Q36 42 56 42Q78 44 80 58Z', '#fff') + ln('M54 43L50 57M66 45L62 57', 2) + c(34, 48, 11, SK) + ln('M29 48Q31 50 33 48M37 48Q39 50 41 48M32 53Q35 55 38 53', 2) + p('M10 57H90L80 82H20Z', '#a86a32') + ln('M16 70H84', 2)
COAT = p('M36 10Q50 20 64 10L96 42L82 58L74 50V94H26V50L18 58L4 42Z', '#fff')
M['coat'] = COAT + clip(COAT, ''.join(f'<rect x="{i * 10}" y="0" width="10" height="100" fill="{f}"/>' for i, f in enumerate(['#e0453a', '#f58a1f', '#fbd434', '#55a63a', '#3a8fd6', '#a764c9', '#e0453a', '#f58a1f', '#fbd434', '#55a63a'])) + ln('M26 72H74', 5, '#7a4a1c')) + COAT.replace('#fff', 'none') + ln('M50 17V94', 2.5)
def scene(sky, hill, inside): 
    r = p('M8 10h84v80H8z', sky)
    return r + clip(r, inside + f'<ellipse cx="50" cy="98" rx="62" ry="28" fill="{hill}"/>') + p('M8 10h84v80H8z', 'none')
M['day'] = scene('#a9defa', '#6cc04a', ''.join(ln(f'M{50 + 20 * math.cos(a * math.pi / 5):.0f} {40 + 20 * math.sin(a * math.pi / 5):.0f}L{50 + 27 * math.cos(a * math.pi / 5):.0f} {40 + 27 * math.sin(a * math.pi / 5):.0f}', 4, '#f2a91d') for a in range(10)) + c(50, 40, 15, '#fbd434'))
M['night'] = scene('#25346b', '#1f5138', p('M58 20A20 20 0 1 0 70 50A17 17 0 0 1 58 20Z', '#fdf0b0') + ''.join(star(x, y, r, '#fff', False) for x, y, r in ((22, 24, 5), (80, 26, 6), (24, 54, 4), (82, 58, 4))))
M['closed'] = p('M18 4h64v92H18z', '#7a4a1c') + p('M24 10h52v86H24z', '#c98546') + p('M32 18h36v28H32z', '#b0713a') + p('M32 56h36v28H32z', '#b0713a') + c(70, 52, 4, GOLD)
M['open'] = p('M30 4h64v92H30z', '#7a4a1c') + p('M36 10h52v86H36z', '#bfe6fb') + flat(p('M36 74h52v22H36z', '#6cc04a')) + c(74, 28, 8, '#fbd434') + p('M36 10L6 18V100L36 96Z', '#c98546') + c(12, 58, 3.5, GOLD)
GL = p('M20 6H80L70 94H30Z', '#eef8fd')
M['empty'] = GL + ln('M30 18L35 70', 3, '#c4dbe6')
M['full'] = GL + flat(p('M23 16H77L68.500 92H31.500Z', '#4aa3e0')) + ln('M22 16H78', 3) + p('M20 6H80L70 94H30Z', 'none')

# The same tree in every season, so only the season changes.
def tree(leaves):
    trunk = p('M45 84Q47 66 44 54L30 42L33 39L47 48L49 30H53L54 47L67 37L70 41L56 56Q54 68 57 84Z', '#7a4a1c')
    return trunk + (join(c(34, 40, 14, leaves), c(50, 29, 16, leaves), c(66, 40, 14, leaves), c(50, 44, 13, leaves)) + p('M46 84Q48 68 47 54H55Q54 68 56 84Z', '#7a4a1c') if leaves else '')
def specks(points, r, f): return ''.join(flat(c(x, y, r, f)) for x, y in points)
M['spring'] = scene('#c5ebfb', '#8fd46a', tree('#f9b3cf') + specks(((32, 36), (44, 24), (56, 32), (66, 42), (48, 44)), 2.5, '#fff')) + ''.join(ln(f'M{x} 86V78', 2.5, '#3c7d28') + flat(c(x, 76, 4, f)) for x, f in ((20, '#e0453a'), (32, '#fbd434'), (70, '#a764c9'), (82, '#f58a1f')))
M['summer'] = scene('#8fd3f7', '#4fa83a', c(80, 24, 8, '#fbd434') + tree('#3f9a3a') + specks(((34, 42), (48, 26), (64, 38), (54, 46)), 3.5, '#e0453a'))
M['fall'] = scene('#fbe6c2', '#c9a04a', tree('#ee7d22') + specks(((34, 36), (54, 24), (66, 44)), 4, '#fbd434') + ''.join(flat(e(x, y, 4.5, 2.8, f, t)) for x, y, f, t in ((18, 48, '#d9402f', 30), (24, 68, '#ee7d22', -20), (80, 58, '#d9402f', 40), (76, 74, '#fbd434', 10), (34, 82, '#d9402f', 0), (66, 84, '#ee7d22', 20))))
M['winter'] = scene('#b9cfe6', '#fff', tree(None) + ln('M31 40L46 48M51 29V38M68 38L56 47', 4, '#fff') + specks(((18, 22), (32, 18), (66, 20), (82, 30), (20, 44), (80, 52), (28, 62), (74, 66), (16, 66)), 3, '#fff'))
M['harp'] = ''.join(ln(f'M{x} {y}V{z}', 2, '#6b707a') for x, y, z in ((36, 30, 78), (44, 30, 72), (52, 28, 66), (60, 24, 58), (68, 20, 50))) + tube('M24 88V22Q26 8 36 16Q54 32 66 14Q74 4 84 14', 7, GOLD) + tube('M26 88Q66 70 82 16', 7, GOLD) + p('M14 86h30v10H14z', '#e0a92e')
M['xylophone'] = ln('M6 30L94 44M6 78L94 64', 6, '#7a4a1c') + ''.join(p(f'M{8 + i * 15} {18 + i * 4}h11v{70 - i * 8}h-11z', f) for i, f in enumerate(('#e0453a', '#f58a1f', '#fbd434', '#55a63a', '#3a8fd6', '#a764c9'))) + ln('M34 96L70 58', 4) + c(72, 56, 6, '#fff')
M['tambourine'] = c(50, 50, 42, '#c98546') + c(50, 50, 32, '#fbf3df') + ''.join(e(round(50 + 37 * math.cos(a * math.pi / 3), 1), round(50 + 37 * math.sin(a * math.pi / 3), 1), 8, 4.5, GOLD, a * 60 + 90) for a in range(6))

PK = '#f58a1f'
M['pumpkin'] = p('M46 28Q44 14 54 6L62 10Q55 18 56 28Z', '#55a63a') + e(24, 60, 18, 28, PK) + e(76, 60, 18, 28, PK) + e(36, 60, 18, 32, PK) + e(64, 60, 18, 32, PK) + e(50, 60, 16, 34, '#fb9a3c')
M['truck'] = p('M4 24H62V72H4Z', '#5ba7dd') + p('M62 38H80L95 54V72H62Z', '#e0453a') + p('M68 44H78L86 54H68Z', '#d8f1fb') + ln('M4 62H62', 2.5) + p('M90 60h5v6h-5z', '#fbd434') + ''.join(c(x, 74, 10, '#434957') + c(x, 74, 4, '#d5dae2') for x in (20, 44, 78))

for medal, rim, face in (('bronze', '#a8622a', '#d98f4e'), ('silver', '#9aa3ad', '#dde2e8'), ('gold', '#e0a21b', '#fbd434')):
    M[f'medal-{medal}'] = p('M20 2H42L58 40L42 48Z', '#d9402f') + p('M80 2H58L42 40L58 48Z', '#3a7fd0') + c(50, 66, 31, rim) + c(50, 66, 23, face) + star(50, 67, 15, '#fff')

def apples(n):
    cols = min(n, 5)
    out = ''
    for i in range(n):
        row = i // 5
        in_row = min(5, n - row * 5)
        x = 100 - in_row * 20 + (i % 5) * 40 + 20
        y = (44 if n <= 5 else 24) + row * 44
        out += c(x, y + 3, 14, '#e0453a') + ln(f'M{x} {y - 10}q0 -5 3 -8', 3)
    return out

def write(name, body, box='-2 -2 104 104'):
    (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{body}</svg>\n')

for name, body in A.items(): write(f'animal-{name}', body)
for name, body in H.items(): write(f'hero-{name}', body)
for name, body in M.items(): write(name, body)
for n in range(1, 11): write(f'count-{n}', apples(n), '0 0 200 90')
