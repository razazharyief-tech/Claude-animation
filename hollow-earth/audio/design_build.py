#!/usr/bin/env python3
"""Sound design for "Hollow Earth": every sound is a real CC0 / CC BY recording from Openverse (Freesound), placed on the
picture's cue times (which follow the voiceover word timings). Writes audio/sounddesign.json for tools/realmix.py."""
import json, glob

def F(n): return glob.glob(f'audio/real/src/{n}.*')[0]
S = {}
def smp(name, src, start=0, end=None, **kw):
    d = {'file': F(src), 'start': start, **kw}
    if end is not None: d['end'] = end
    d.setdefault('norm_peak_db', -3); S[name] = d

smp('swosh', 'swosh', fade_out=0.05); smp('swosh_lo', 'swosh', pitch=-6, fade_out=0.05)
smp('pop', 'pop2'); smp('pop_lo', 'pop5', pitch=-4)
smp('ding', 'bell_ding', 0, 2.4, fade_out=0.8); smp('ding_hi', 'bell_ding', 0, 2.4, pitch=5, fade_out=0.8); smp('ding_s', 'ding1', 0, 0.52, pitch=7, fade_out=0.2)
smp('thud', 'heavy_thud', 0.6, 2.2, fade_out=0.4); smp('thud_hi', 'heavy_thud', 0.6, 1.6, pitch=5, fade_out=0.3); smp('fall', 'bodyfall', 0, 0.35)
smp('hatch', 'rusty_hatch', 0, 4.5, fade_out=0.6); smp('hatch_fast', 'rusty_hatch', 0.5, 2.2, pitch=3, fade_out=0.3)
smp('steps_walk', 'walk_gravel', 0, 4.4, fade_out=0.2); smp('steps_run', 'run_gravel', 0, 3.2, fade_out=0.2)
smp('stairs', 'stone_stairs', 2, 6.2, fade_in=0.2, fade_out=0.3, norm_peak_db=-6); smp('stairs_fast', 'stone_stairs', 2, 6.2, pitch=4, fade_out=0.3, norm_peak_db=-6)
smp('crack', 'rock_collapse', 0, 1.07, fade_out=0.2); smp('rubble', 'rubble1', 0, 6.1, fade_out=1.0); smp('rubble2', 'rubble2', 0, 5, fade_out=1.0); smp('pebbles', 'pebbles', 0, 1.0)
smp('fallwind', 'wind_scape', 0, 5.4, fade_in=0.3, fade_out=0.5, pitch=3, eq={'hp': 200})
smp('splash', 'big_splash', 0, 1.73, fade_out=0.3); smp('splash2', 'rock_splash', 0, 3.3, fade_out=0.5)
smp('underwater', 'underwater', 0, 1.6, fade_in=0.05, fade_out=0.3); smp('bubbles', 'bubbles', 0, 3.0, fade_out=0.6)
smp('swim', 'swimming', 0.5, 2.6, fade_out=0.3); smp('stroke', 'swimming', 1.0, 1.7, fade_out=0.15); smp('stroke2', 'swimming', 3.0, 3.7, fade_out=0.15)
smp('shimmer', 'shimmer', 0, 4.5, fade_out=1.2); smp('shimmer_s', 'shimmer', 0, 2.0, pitch=4, fade_out=0.6)
smp('grind', 'stone_grind', 0, 4.05, fade_out=0.4); smp('scrape', 'stone_scrape', 0, 1.52, fade_out=0.2); smp('door_close', 'stone_door_close', 0, 2.55, fade_out=0.4)
smp('chest', 'chest_creak', 0, 1.92, fade_out=0.3); smp('paper', 'map_unfold', 0, 1.42, fade_out=0.2)
smp('roar1', 'roar_didg', 0, 3.1, fade_out=0.6, pitch=-3); smp('roar2', 'roar_low', 0, 4.4, fade_out=0.8); smp('roar3', 'roar2', 0, 4.8, fade_out=0.8, pitch=-2)
smp('heart', 'heartbeat', 0, 3.6, fade_out=0.3)
smp('gust', 'wind_gust', 0.25, 7.7, fade_in=0.25, fade_out=1.5)

P = []
def at(t, s, g=0, pan=0, align='attack', bus='sfx'): P.append({'sample': s, 'at': round(t, 3), 'gain_db': g, 'pan': pan, 'align': align, 'bus': bus})

# --- the surface ---
at(0.2, 'steps_walk', -8, -0.3, 'start'); at(4.45, 'steps_walk', -9, 0.2, 'start')
at(5.0, 'pop', -8); at(6.7, 'pebbles', -10)
at(9.6, 'pop_lo', -10)
at(11.15, 'hatch', -3, 0.2, 'start'); at(12.55, 'thud', -6, 0.2)
at(13.6, 'stairs', -6, 0, 'start')
# --- down, the collapse, the fall ---
at(14.8, 'stairs', -5, 0, 'start')
at(17.95, 'crack', -2); at(18.3, 'pebbles', -6, 0.3); at(18.9, 'pebbles', -7, -0.3); at(19.75, 'rubble', -1, 0, 'start'); at(19.8, 'swosh_lo', -3)
at(20.95, 'fallwind', -3, 0, 'start'); at(22.5, 'thud_hi', -4, 0.3); at(22.52, 'swosh', -6); at(23.8, 'thud_hi', -4, -0.3); at(23.82, 'swosh', -6)
at(25.6, 'swosh_lo', -4)
# --- splash, the grotto ---
at(26.32, 'splash', 0); at(26.34, 'splash2', -4); at(26.45, 'underwater', -6, 0, 'start'); at(26.6, 'bubbles', -10, 0, 'start')
at(27.25, 'stroke', -8); at(28.9, 'swim', -8, 0, 'start'); at(29.0, 'pop', -10)
# --- the inner world ---
at(31.6, 'shimmer', -8); at(34.0, 'shimmer_s', -8, 0.3); at(38.64, 'shimmer', -6, 0.2); at(42.4, 'pop_lo', -10)
# --- forest + carving + globe ---
at(44.0, 'steps_walk', -10, -0.2, 'start')
at(49.28, 'shimmer', -5); at(49.3, 'scrape', -8)
at(50.4, 'pop', -6); at(50.45, 'shimmer_s', -8); at(59.35, 'thud', -4)
at(62.3, 'steps_walk', -11, 0, 'start'); at(65.5, 'shimmer_s', -9)
at(69.12, 'shimmer', -6); at(74.7, 'steps_walk', -10, 0, 'start'); at(77.9, 'pop_lo', -10)
# --- library + map ---
at(81.0, 'chest', -4, 0.2); at(82.5, 'shimmer', -7); at(82.64, 'paper', -4); at(83.2, 'ding_s', -8)
at(85.5, 'shimmer', -6); at(94.2, 'shimmer_s', -7)
at(97.2, 'paper', -8, -0.3); at(98.4, 'paper', -9, 0.3); at(101.0, 'paper', -7)
at(104.0, 'ding_s', -9)
at(107.9, 'swosh_lo', -6); at(108.2, 'shimmer', -7); at(110.4, 'swosh_lo', -8)
at(112.5, 'paper', -10); at(114.0, 'paper', -11); at(115.84, 'ding', -4); at(118.7, 'shimmer', -5); at(118.72, 'scrape', -7)
at(121.35, 'grind', -2, 0, 'start'); at(122.4, 'grind', -5, 0.1, 'start'); at(123.0, 'shimmer', -8)
at(127.1, 'shimmer_s', -9); at(129.4, 'ding_s', -10, -0.3); at(129.7, 'ding_s', -11, 0.3)
# --- rowing, the creature ---
for k in range(10):
    t = 134.0 + k * 0.98
    if t < 140.3: at(t, 'stroke' if k % 2 == 0 else 'stroke2', -10, 0.2 * (-1) ** k)
at(138.9, 'heart', -6); at(140.4, 'bubbles', -6, 0, 'start'); at(141.4, 'bubbles', -5, -0.2, 'start')
at(142.6, 'splash2', 0); at(142.65, 'rubble2', -6, 0, 'start'); at(143.4, 'roar1', -1); at(143.42, 'roar2', -4)
for k in range(8):
    t = 144.2 + k * 0.6
    at(t, 'stroke' if k % 2 == 0 else 'stroke2', -6, 0.2 * (-1) ** k)
at(146.0, 'roar3', -5, -0.4); at(147.5, 'splash', -11, -0.3)
# --- the monument ---
at(148.9, 'steps_walk', -10, 0, 'start'); at(158.0, 'shimmer', -4); at(158.05, 'scrape', -9)
at(160.75, 'heart', -4); at(162.0, 'heart', -6)
# --- the escape ---
at(163.35, 'steps_run', -6, 0.3, 'start'); at(164.95, 'steps_run', -6, -0.3, 'start'); at(166.45, 'steps_run', -7, 0.2, 'start'); at(168.0, 'steps_run', -7, -0.2, 'start')
at(169.6, 'stairs_fast', -5, 0, 'start')
at(172.65, 'hatch_fast', -4); at(173.25, 'thud', -10); at(173.3, 'fall', -8)
# --- the twist ---
at(177.2, 'paper', -6); at(183.0, 'shimmer', -6); at(183.05, 'paper', -6)
at(186.6, 'heart', -4); at(188.05, 'ding_s', -6); at(188.7, 'ding_s', -9); at(189.4, 'ding_s', -11)
at(191.4, 'swosh_lo', -4); at(191.45, 'heart', -4)

AMB = [
    {'file': F('mountain_wind'), 'src_start': 2, 'src_end': 58, 'at': 0, 'until': 14.9, 'fade_in': 0.6, 'fade_out': 0.6, 'gain_db': 0},
    {'file': F('drip'), 'src_start': 2, 'src_end': 40, 'at': 14.8, 'until': 21.0, 'fade_in': 0.4, 'fade_out': 0.4, 'gain_db': 2},
    {'file': F('waterfall'), 'src_start': 2, 'src_end': 24, 'at': 26.2, 'until': 31.6, 'fade_in': 0.1, 'fade_out': 0.6, 'gain_db': -4},
    {'file': F('forest_bird'), 'src_start': 1, 'src_end': 33, 'at': 31.5, 'until': 67.4, 'fade_in': 1.0, 'fade_out': 0.6, 'gain_db': 2},
    {'file': F('jungle'), 'src_start': 0, 'src_end': 17.9, 'at': 44.0, 'until': 62.4, 'fade_in': 0.6, 'fade_out': 0.6, 'gain_db': -6},
    {'file': F('mountain_wind'), 'src_start': 10, 'src_end': 58, 'at': 67.35, 'until': 79.25, 'fade_in': 0.6, 'fade_out': 0.4, 'gain_db': -4},
    {'file': F('drip'), 'src_start': 5, 'src_end': 40, 'at': 79.2, 'until': 123.2, 'fade_in': 0.5, 'fade_out': 0.6, 'gain_db': -2},
    {'file': F('water_lap'), 'src_start': 2, 'src_end': 55, 'at': 123.05, 'until': 148.9, 'fade_in': 0.8, 'fade_out': 0.8, 'gain_db': 0},
    {'file': F('mountain_wind'), 'src_start': 20, 'src_end': 58, 'at': 148.8, 'until': 163.4, 'fade_in': 0.8, 'fade_out': 0.4, 'gain_db': -3},
    {'file': F('mountain_wind'), 'src_start': 4, 'src_end': 58, 'at': 172.6, 'until': 195.24, 'fade_in': 0.5, 'fade_out': 2.0, 'gain_db': 0},
]
MUSIC = {'file': F('mystery_music'), 'gain_db': 0, 'segments': [
    {'src_from': 2.0, 'src_to': 28.6, 'at': 0.0, 'until': 26.3, 'fade_in': 0.5, 'fade_out': 0.25},
    {'src_from': 28.0, 'src_to': 104.0, 'at': 44.0, 'until': 119.7, 'fade_in': 1.2, 'fade_out': 1.0},
    {'src_from': 140.0, 'src_to': 152.0, 'at': 163.35, 'until': 174.1, 'fade_in': 0.1, 'fade_out': 0.8, 'gain_db': -4},
    {'src_from': 151.0, 'src_to': 175.0, 'at': 174.0, 'until': 195.24, 'fade_in': 1.0, 'fade_out': 2.5},
]}
# extra music beds go through the ambience mechanism on the music bus
AMB += [
    {'file': F('emotional_ost'), 'src_start': 118, 'src_end': 140, 'at': 31.4, 'until': 44.1, 'fade_in': 1.6, 'fade_out': 1.2, 'gain_db': 4, 'bus': 'music'},
    {'file': F('emotional_ost'), 'src_start': 138, 'src_end': 160, 'at': 119.6, 'until': 133.9, 'fade_in': 1.5, 'fade_out': 1.2, 'gain_db': 4, 'bus': 'music'},
    {'file': F('dark_ambience'), 'src_start': 2, 'src_end': 48, 'at': 133.75, 'until': 163.5, 'fade_in': 1.5, 'fade_out': 0.6, 'gain_db': -6, 'bus': 'music'},
]
D = {'duration': 195.24, 'samples': S, 'place': P, 'ambience': AMB, 'music': MUSIC,
     'buses': {'sfx': {'gain_db': -9}, 'amb': {'gain_db': -15}, 'music': {'gain_db': -15}},
     'voice': {'file': 'audio/vo.wav', 'gain_db': -1, 'duck': {'music': -8, 'sfx': -5, 'amb': -3}}}
json.dump(D, open('audio/sounddesign.json', 'w'), indent=1)
print(len(S), 'samples,', len(P), 'placements')
