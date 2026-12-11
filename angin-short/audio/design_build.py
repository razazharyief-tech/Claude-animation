#!/usr/bin/env python3
"""Sound design for "Lelaki yang menjual angin": every sound is a real CC0 / CC BY recording from Openverse (Freesound),
placed on the picture's cue times (which follow the voiceover word timings). Writes audio/sounddesign.json for tools/realmix.py."""
import json, glob

def F(n): return glob.glob(f'audio/real/src/{n}.*')[0]

S = {}
def smp(name, src, start=0, end=None, **kw):
    d = {'file': F(src), 'start': start, **kw}
    if end is not None: d['end'] = end
    d.setdefault('norm_peak_db', -3); S[name] = d

# ---- one-shots ----
smp('swosh', 'swosh', fade_out=0.05)
smp('swosh_lo', 'swosh', pitch=-5, fade_out=0.05)
smp('gust', 'wind_gust', 0.25, 7.7, fade_in=0.25, fade_out=1.5)
smp('blast', 'wind_scape', 0, 4.0, fade_in=0.08, fade_out=1.2, eq={'hp': 120})
smp('flap', 'flag', 8.0, 13.0, fade_in=0.2, fade_out=0.4)
smp('flap_short', 'flag_flap', 2.6, 3.8, fade_out=0.2)
smp('ding', 'bell_ding', 0.0, 2.4, fade_out=0.8)
smp('ding_hi', 'bell_ding', 0.0, 2.4, pitch=5, fade_out=0.8)
smp('ding_small', 'ding1', 0, 0.52, pitch=7, fade_out=0.2)
smp('kaching', 'chching', 0.05, 1.45, fade_out=0.3)
smp('bag_grab', 'bag_rustle', 8.0, 9.0, fade_in=0.03, fade_out=0.2, norm_peak_db=-6)
smp('bag_long', 'bag_rustle', 19.0, 21.0, fade_in=0.1, fade_out=0.3, norm_peak_db=-6)
smp('bag_untie', 'bag_rustle', 22.0, 23.4, fade_in=0.05, fade_out=0.2, norm_peak_db=-6)
smp('run', 'run_grass', 0.0, 2.19, fade_out=0.1)
smp('steps', 'steps_grass', 0.0, 2.21, fade_out=0.1)
smp('boing', 'harp_boing', 0, 0.77, fade_out=0.1)
smp('boing_big', 'boing', 0.1, 2.25, fade_out=0.4)
smp('hammer', 'hammer_wood', 2.46, 2.92, fade_out=0.08)
smp('hammer2', 'hammer_wood', 3.0, 3.45, fade_out=0.08, pitch=1.5)
smp('knock', 'gavel', 0.2, 1.0, fade_out=0.15)
smp('clank', 'clank_ring', 0.3, 2.0, fade_out=0.6)
smp('clank_lo', 'clank_ring', 0.3, 2.0, pitch=-5, fade_out=0.6)
smp('barrel', 'metal_barrel', 0, 1.89, fade_out=0.4)
smp('thud', 'heavy_thud', 0.6, 2.2, fade_out=0.4)
smp('thud_s', 'thud', 0, 0.17)
smp('fall', 'bodyfall', 0, 0.35)
smp('pop', 'pop2', 0, 0.14)
smp('pop_lo', 'pop5', 0, 0.13, pitch=-4)
smp('coin', 'coin_drop', 0, 1.53, fade_out=0.3)
smp('coin_s', 'coin1', 0, 0.32)
smp('engine_start', 'old_car_start', 0.4, 7.5, pitch=3, fade_out=0.6, eq={'hp': 90})
smp('inflate', 'inflate', 0.4, 3.6, pitch=4, fade_out=0.15)
smp('release', 'expels_air', 0.0, 3.2, fade_in=0.02, fade_out=0.8)
smp('scream', 'balloon_scream', 0.0, 2.2, fade_out=0.4)
smp('hiss', 'hiss', 0.1, 1.47, fade_out=0.3)
smp('trombone', 'sad_trombone', 0.0, 5.2, fade_out=0.6)
smp('cheer', 'crowd_cheer', 0.0, 7.4, fade_in=0.05, fade_out=1.5)
smp('fan_spinup', 'desk_fan', 0.0, 3.0, fade_in=1.2, fade_out=0.3)

P = []
def at(t, s, g=0, pan=0, align='attack', bus='sfx'): P.append({'sample': s, 'at': round(t, 3), 'gain_db': g, 'pan': pan, 'align': align, 'bus': bus})

# --- courtyard: the gust ---
at(4.9, 'gust', 0, -0.3, 'start'); at(5.3, 'swosh', -2, 0.4); at(5.35, 'swosh_lo', -4, -0.4)
at(7.3, 'flap', -6, 0.2, 'start')                                # hair + shirt flapping
at(8.85, 'swosh', -6, -0.3)
# the idea
at(12.48, 'ding', -2); at(12.5, 'pop', -8)
# catch the wind, sell it
at(15.1, 'swosh', -3, 0.2); at(15.32, 'thud_s', -10); at(16.15, 'kaching', -2)
# grabs the bag, runs
at(17.1, 'swosh_lo', -6); at(18.7, 'bag_grab', -2); at(19.35, 'swosh', -5, -0.4)
at(19.85, 'run', -3, 0, 'start'); at(19.85, 'bag_long', -6, 0.2, 'start')
for i, t in enumerate([21.75, 22.05, 22.35, 22.65]): at(t, 'swosh', -4 - i, (-1) ** i * 0.3); at(t + 0.02, 'flap_short', -12)
at(23.15, 'boing', -3); at(23.0, 'bag_grab', -10)
at(24.32, 'swosh_lo', -3)
# building
for i, t in enumerate([26.0, 26.33, 26.66, 27.0, 27.4, 27.73, 28.06, 28.4]): at(t, 'hammer' if i % 2 == 0 else 'hammer2', -2 - (i % 3), 0.15)
for t, n in [(29.95, 'thud'), (30.86, 'clank'), (31.95, 'thud'), (32.2, 'clank_lo'), (32.45, 'barrel'), (32.75, 'boing'), (33.05, 'clank'), (33.35, 'thud_s'), (33.7, 'hiss'), (34.0, 'knock')]:
    at(t, n, -3, 0.1)
at(29.75, 'swosh_lo', -6, 0.3); at(30.7, 'swosh_lo', -7, -0.3)
at(33.45, 'boing_big', -6)
# hours of work (time-lapse: a sped-up rattle of tools)
for k in range(6):
    t = 35.0 + k * 0.33; at(t, ['hammer', 'clank', 'hammer2', 'knock', 'clank_lo', 'hammer'][k], -6, (-1) ** k * 0.4)
at(36.4, 'swosh', -6); at(36.7, 'swosh_lo', -6)
at(36.95, 'engine_start', -7, -0.2, 'start')
at(37.3, 'inflate', -3, 0.3, 'start')
at(38.16, 'ding_hi', -6); at(38.2, 'pop', -6)
for i in range(6): at(39.0 + i * 0.22, 'pop' if i % 2 == 0 else 'pop_lo', -6, -0.5 + i * 0.2)
# the stall
at(42.2, 'swosh', -4); at(42.32, 'thud', -6); at(42.5, 'pop', -8); at(42.7, 'pop_lo', -8)
at(43.55, 'knock', -3); at(43.6, 'thud_s', -8)
at(44.55, 'ding_small', -6, -0.3); at(45.6, 'ding_small', -5, 0.3); at(45.62, 'ding', -12)
# the customer
at(47.0, 'steps', -8, 0.4, 'start')
at(49.0, 'kaching', -3); at(49.45, 'bag_grab', -8)
at(51.1, 'bag_untie', -5, 0.3, 'start')
at(52.44, 'pop', -4, 0.3)
at(53.2, 'release', -1, 0.2); at(53.25, 'blast', -4, 0, 'start'); at(53.4, 'scream', -9, 0.3, 'start')
at(54.5, 'blast', -2, -0.2, 'start'); at(54.5, 'swosh_lo', -3)
at(55.62, 'swosh', -4); at(55.9, 'fall', -2, -0.2); at(55.92, 'thud', -6, -0.2)
# refund
at(57.6, 'swosh', -8); at(58.05, 'coin', -6, 0.2)
# disappointment
at(58.8, 'trombone', -7)
# not giving up, a better idea
at(61.7, 'swosh_lo', -6); at(62.88, 'swosh', -3)
at(64.95, 'ding', -3); at(65.8, 'ding_hi', -3); at(65.85, 'ding_small', -6)
# the fan
at(66.3, 'steps', -9, -0.3, 'start'); at(67.6, 'steps', -10, 0.4, 'start')
at(68.0, 'pop', -5); at(68.62, 'knock', -8); at(68.65, 'thud_s', -6)
at(68.7, 'fan_spinup', -6, 0, 'start')
at(69.0, 'swosh', -8, 0.4)
at(69.85, 'kaching', -6); at(69.8, 'coin_s', -6)
# congratulations
at(71.02, 'cheer', -6, 0, 'start'); at(71.05, 'pop', -3); at(71.1, 'pop_lo', -4, 0.4); at(71.08, 'ding_hi', -8)

# ---- beds ----
AMB = [
    # courtyard: quiet backyard birds; garden: same field recording further in
    {'file': F('backyard'), 'src_start': 2, 'src_end': 60, 'at': 0, 'until': 19.9, 'fade_in': 0.5, 'fade_out': 0.3, 'gain_db': 6},
    {'file': F('backyard'), 'src_start': 3, 'src_end': 60, 'at': 19.85, 'until': 25.75, 'fade_in': 0.1, 'fade_out': 0.2, 'gain_db': 6},
    {'file': F('backyard'), 'src_start': 2, 'src_end': 60, 'at': 25.68, 'until': 41.5, 'fade_in': 0.1, 'fade_out': 0.2, 'gain_db': 6},
    {'file': F('backyard'), 'src_start': 10, 'src_end': 70, 'at': 41.45, 'until': 76.5, 'fade_in': 0.1, 'fade_out': 1.5, 'gain_db': 7},
    # the wind: a gentle breeze, then the long strong wind under the gust
    {'file': F('breeze'), 'src_start': 2, 'src_end': 30, 'at': 0, 'until': 4.95, 'fade_in': 0.5, 'fade_out': 0.3, 'gain_db': -10},
    {'file': F('wind3'), 'src_start': 3, 'src_end': 23, 'at': 5.0, 'until': 11.6, 'fade_in': 0.4, 'fade_out': 1.4, 'gain_db': 2},
    {'file': F('wind3'), 'src_start': 5, 'src_end': 23, 'at': 19.85, 'until': 23.9, 'fade_in': 0.1, 'fade_out': 0.8, 'gain_db': -2},
    # the machine: engine running + metal rattle + the giant fan, from switch-on to the end of the bag shot
    {'file': F('old_car_start'), 'src_start': 9, 'src_end': 27, 'at': 38.3, 'until': 41.5, 'fade_in': 0.6, 'fade_out': 0.3, 'gain_db': -8, 'pitch': 3, 'bus': 'sfx', 'eq': {'hp': 90}},
    {'file': F('machinery'), 'src_start': 0, 'src_end': 5.5, 'at': 37.1, 'until': 41.5, 'fade_in': 0.3, 'fade_out': 0.3, 'gain_db': -10, 'bus': 'sfx'},
    {'file': F('fan_motor'), 'src_start': 0.5, 'src_end': 8.5, 'at': 37.0, 'until': 41.5, 'fade_in': 0.5, 'fade_out': 0.3, 'gain_db': -10, 'bus': 'sfx'},
    # the final fan in front of the stall
    {'file': F('desk_fan'), 'src_start': 2, 'src_end': 14.5, 'at': 69.3, 'until': 76.5, 'fade_in': 0.4, 'fade_out': 1.5, 'gain_db': -12, 'bus': 'sfx'},
    {'file': F('breeze'), 'src_start': 5, 'src_end': 30, 'at': 69.0, 'until': 76.5, 'fade_in': 0.6, 'fade_out': 1.5, 'gain_db': -6},
]
MUSIC = {'file': F('numskull'), 'gain_db': 0, 'segments': [
    {'src_from': 0.0, 'src_to': 51.2, 'at': 0.0, 'until': 58.65, 'fade_in': 0.02, 'fade_out': 0.35},
    {'src_from': 25.6, 'src_to': 51.2, 'at': 61.55, 'until': 76.5, 'fade_in': 0.25, 'fade_out': 1.8},
]}
D = {'duration': 76.5, 'samples': S, 'place': P, 'ambience': AMB, 'music': MUSIC,
     'buses': {'sfx': {'gain_db': -9}, 'amb': {'gain_db': -14}, 'music': {'gain_db': -15}},
     'voice': {'file': 'audio/vo.wav', 'gain_db': -1, 'duck': {'music': -8, 'sfx': -5, 'amb': -3}}}
json.dump(D, open('audio/sounddesign.json', 'w'), indent=1)
print(len(S), 'samples,', len(P), 'placements')
