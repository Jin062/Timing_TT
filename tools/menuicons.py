#!/usr/bin/env python3
"""Menu icons: one hand for all of them (dark outline, flat colour, one shade, one light), written to public/icons/*.svg.
Run: python3 tools/menuicons.py"""
import pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'icons'
E = '#0b1233'
def star(cx, cy, r, k=.46):
    import math
    return 'M' + 'L'.join(f'{cx+(r if i%2==0 else r*k)*math.sin(i*math.pi/5):.1f} {cy-(r if i%2==0 else r*k)*math.cos(i*math.pi/5):.1f}' for i in range(10)) + 'Z'
def p(d, fill='none', o=True, w=3, **k):
    x = ''.join(f' {a.replace("_","-")}="{v}"' for a, v in k.items())
    return f'<path d="{d}" fill="{fill}"' + (f' stroke="{E}" stroke-width="{w}"' if o else '') + x + '/>'
def c(x, y, r, fill, o=True, w=3):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"' + (f' stroke="{E}" stroke-width="{w}"' if o else '') + '/>'
def rc(x, y, w, h, r, fill, o=True, sw=3):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"' + (f' stroke="{E}" stroke-width="{sw}"' if o else '') + '/>'
def line(d, col, w=3):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}"/>'
def racket(rot, x, y, face, dark, s=1):
    return (f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">' + rc(-4.5, 13, 9, 21, 3.5, '#e2a565') + p('M-4 14H-.5V33H-2.5Q-4 33-4 31Z', '#c07f41', False)
            + p('M0-18C11-18 18-10 18-1C18 9 11 14 6 17H-6C-11 14-18 9-18-1C-18-10-11-18 0-18Z', face) + p('M-6 15.4H6C11 13 16.4 8 16.4-1C16.4-5 15-9 12-12C13 2 4 10-9 11.8Z', dark, False)
            + line('M-11.500-3.500C-11-8-8-11-4-12', 'rgba(255,255,255,.55)', 2.6) + '</g>')
RED, RD, BLK, BD = '#f0404f', '#c42338', '#3d4a86', '#2a3466'
G, GD, W, WD = '#ffce3a', '#e89a18', '#ffffff', '#cfd9f5'
I = {
 'story': p('M32 17C25 11 14 10 5 12V50C14 48 25 49 32 55C39 49 50 48 59 50V12C50 10 39 11 32 17Z', '#8a4a22') + p('M32 16C26 10 16 9 8 10V45C16 44 26 45 32 50Z', '#fff3d9', w=2.6) + p('M32 16C38 10 48 9 56 10V45C48 44 38 45 32 50Z', '#ffe6b5', w=2.6)
   + line('M14 19C18 19 22 20 26 22M14 27C18 27 22 28 26 30M14 35C18 35 22 36 26 38', '#c99a5b', 2.6) + p(star(45, 28, 9), RED, w=2.4),
 'ranked': p('M32 4L55 12V30C55 45 45 55 32 60C19 55 9 45 9 30V12Z', G) + p('M32 11L48.500 16.700V30C48.500 41 41.500 48.500 32 52.500C22.500 48.500 15.500 41 15.500 30V16.700Z', '#7a55f0', w=2.6)
   + p('M32 12.700V51C40.500 47 47.200 40.500 47.200 30V17.700Z', '#5d39cf', False) + p(star(32, 31, 12), W, w=2.4),
 'tour': c(29, 35, 24, '#35a8f5') + p('M12 22C17 17 24 19 26 24C28 30 20 31 20 37C20 43 13 41 7 35C7 30 9 26 12 22Z', '#5fd07a', False) + p('M33 40C39 36 47 39 50 43C46 51 38 57 32 57.500C29 51 27 45 33 40Z', '#5fd07a', False)
   + p('M29 57.500C41 57.500 51.500 48 51.500 35C51.500 26 47 19 41 15.500C47 32 38 48 18 55Q23 57.500 29 57.500Z', 'rgba(11,18,80,.22)', False) + c(29, 35, 24, 'none') + p('M60 5L27 20L38 25L42 37Z', W, w=2.8) + p('M60 5L38 25L42 37Z', WD, w=2.4),
 'tower': p('M14 53H50V60H14Z', '#9aa6d8') + p('M19 40H45V53H19Z', '#f0404f') + p('M28 44H36V53H28Z', '#7d1326', w=2.4) + p('M8 41C15 40 18 36 20 32H44C46 36 49 40 56 41Z', G) + p('M22 24H42V32H22Z', '#f0404f') + p('M13 25C19 24 22 20 24 16H40C42 20 45 24 51 25Z', G)
   + p('M22 17C27 15 30 11 32 5C34 11 37 15 42 17Z', G) + p('M13 39.200H51C47.500 38 45.500 36 44 33.500H42C42 36 30 37.800 13 39.200Z', GD, False) + p('M18 23.300H46.500C43.500 22 41.500 20 40 17.500H38C38 20 28 22 18 23.300Z', GD, False),
 'scen': c(30, 34, 25, RED) + c(30, 34, 17.5, W, w=0) + c(30, 34, 11, RED, w=0) + p('M30 59C44 59 55 48 55 34C55 27 52 20.500 47 16C52 36 36 50 12 51.500Q20 59 30 59Z', 'rgba(60,0,30,.2)', False) + c(30, 34, 25, 'none') + c(30, 34, 4.5, W, w=0)
   + line('M31 33L48 16', E, 6.5) + line('M31 33L48 16', G, 2.6) + p('M46 18V9L54 2V10H62L55 18Z', G, w=2.8),
 'versus': racket(40, 40, 25, '#3f7bff', '#2a58cf', .98) + racket(-40, 24, 25, RED, RD, .98) + c(32, 6, 4.6, W, w=2.6),
 'train': rc(9, 34, 38, 19, 4, '#4f6de0') + p('M10.500 45H45.500V49Q45.500 51.500 43 51.500H13Q10.500 51.500 10.500 49Z', '#3650b8', False) + p('M7 17H45L39 34H13Z', '#c5d1f7') + ''.join(c(x, y, 5, W, w=2.4) for x, y in [(14, 14), (26, 10), (38, 14), (20, 17), (32, 17)])
   + p('M7 18H45V23H7Z', '#8ea1e0') + p('M47 37H58V46H47Z', G) + c(60, 41.5, 3.2, W, w=2.2) + c(18, 54, 6, '#2a3466') + c(38, 54, 6, '#2a3466') + c(18, 54, 1.8, WD, False) + c(38, 54, 1.8, WD, False) + c(17, 41, 2.6, '#5ff0b0', False),
 'achieve': p('M17 4H29L35 26L27 30Z', '#4f8bff') + p('M47 4H35L29 26L37 30Z', RED) + c(32, 41, 19, G) + c(32, 41, 13, '#ffe07a', w=0) + p('M32 60C43 60 51 51.500 51 41C51 37 50 33 47 30C48 44 38 54 21 55Q26 60 32 60Z', GD, False) + c(32, 41, 19, 'none') + p(star(32, 41, 9.5), W, w=2.4),
 'gear': racket(38, 34, 25, RED, RD, 1.22) + c(52, 52, 7, '#ffa33a', w=2.8),
 'char': p('M22 7C26 12 38 12 42 7L53 11L62 25L51 32L48 28V57H16V28L13 32L2 25L11 11Z', '#3f7bff') + p('M48 28V57H34C44 48 46 30 44 9L53 11L62 25L51 32Z', '#2a58cf', False) + p('M22 7C26 12 38 12 42 7L53 11L62 25L51 32L48 28V57H16V28L13 32L2 25L11 11Z')
   + p('M22 7C26 12 38 12 42 7L38 6H26Z', W, w=2.6) + line('M17.500 47H46.500', W, 4) + p(star(32, 30, 8), G, w=2.2),
 'shop': p('M21 22C21 2 43 2 43 22', w=8) + line('M21 22C21 2 43 2 43 22', WD, 3) + p('M9 19H55L59 59H5Z', RED) + p('M43 20.500H53.600L57.300 57.500H33C43 48 45 34 43 20.500Z', RD, False) + p('M22 32H42L48 39L32 53L16 39Z', '#5fe6f5', w=2.6) + p('M32 53L48 39H38Z', '#25b4d8', False) + line('M16 39H48M26 32.500L25 39L32 52M38 32.500L39 39L32 52', E, 1.8),
 'guide': p('M32 4C45 4 53 13 53 24C53 33 46 37 43 45H21C18 37 11 33 11 24C11 13 19 4 32 4Z', G) + p('M43 45C46 37 53 33 53 24C53 17 50 11 45 8C48 24 42 36 30 45Z', GD, False) + p('M32 4C45 4 53 13 53 24C53 33 46 37 43 45H21C18 37 11 33 11 24C11 13 19 4 32 4Z') + rc(21, 45, 22, 8, 3, '#c5d1f7') + rc(25, 52, 14, 8, 4, '#8ea1e0')
   + line('M18.500 23C19 16 23 12 28 11', W, 3.4) + line('M25 27L29 31L35 24L39 28M32 29V43', '#a65b00', 2.6),
 'tech': rc(9, 5, 46, 54, 6, '#2f5be0') + p('M10.500 50H53.500V53Q53.500 57.500 49 57.500H15Q10.500 57.500 10.500 53Z', W, False) + p('M10.500 48.500H53.500', w=2.4) + p('M10.500 11Q10.500 6.500 15 6.500H18V47.500H10.500Z', '#2447b5', False) + p('M39 11L25 30H33L29 44L44 24H36Z', G, w=2.6),
 'tut': rc(9, 9, 46, 51, 6, '#3f7bff') + rc(15, 17, 34, 37, 3, W, False) + p('M37 17H46Q49 17 49 20V51Q49 54 46 54H26C38 46 41 32 37 17Z', WD, False) + rc(21, 4, 22, 11, 4, G) + p('M26 24V47L45 35.500Z', '#ff9527'),
 'cpu': line('M32 14V8', E, 7) + line('M32 14V8', '#c5d1f7', 2.6) + c(32, 6.5, 4.5, RED, w=2.6) + rc(3, 27, 9, 16, 4, '#8ea1e0') + rc(52, 27, 9, 16, 4, '#8ea1e0') + rc(8, 14, 48, 44, 11, '#c5d1f7') + p('M54.500 25V47Q54.500 56.500 45 56.500H19C40 54 50 42 49 17Q54.500 20 54.500 25Z', '#9fb0ea', False) + rc(14, 22, 36, 21, 8, '#16205c')
   + c(24, 32.5, 4.6, '#5ff0e6', False) + c(40, 32.5, 4.6, '#5ff0e6', False) + line('M24 50H40', E, 3),
 'surv': rc(27, 2, 10, 9, 3, G) + line('M50 15L54 11', E, 7) + line('M50 15L54 11', G, 2.6) + c(32, 36, 24, '#23b06e') + p('M32 58.500C45 58.500 54.500 48.500 54.500 36C54.500 29 51.500 23 47 19C50 38 36 52 14 50Q21 58.500 32 58.500Z', '#168452', False) + c(32, 36, 24, 'none') + c(32, 36, 16, W, w=2.6) + p('M32 36V22.500A13.500 13.500 0 0 1 43.700 42.700Z', '#ffa33a', False) + line('M32 36V25M32 36L39 40', E, 3) + c(32, 36, 2.6, E, False),
 'friend': p('M3 55C3 43 10 38 19 38C28 38 35 43 35 55Z', RED) + c(19, 25, 11.5, '#ffd2a8') + p('M7.500 24C7 14 14 11 20 12C27 12 31 17 30.500 24C25 22 23 20 21 18C18 21 13 23 7.500 24Z', '#5b3320', w=2.6) + p('M29 55C29 43 36 38 45 38C54 38 61 43 61 55Z', '#3f7bff') + c(45, 25, 11.5, '#ffd2a8')
   + p('M33.500 24C33 14 40 11 46 12C53 12 57 17 56.500 24C52 20 40 19 33.500 24Z', '#1d2550', w=2.6) + c(32, 8, 5, W, w=2.6),
 'local': rc(3, 15, 58, 36, 6, '#e6ecff') + p('M4.500 44H59.500V45Q59.500 49.500 55 49.500H9Q4.500 49.500 4.500 45Z', '#aebbe8', False) + ''.join(rc(8 + i * 8.2, 20 + j * 8, 6.4, 6, 1.8, (RED if i < 3 else '#3f7bff'), False) for i in range(6) for j in range(2)) + rc(16, 36.5, 32, 5.6, 2, '#8ea1e0', False) + line('M32 15V10', E, 3),
}
def main():
    for k, v in I.items():
        (OUT / f'{k}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256" stroke-linejoin="round" stroke-linecap="round">{v}</svg>\n')
    print(len(I), 'icons')
if __name__ == '__main__':
    main()
