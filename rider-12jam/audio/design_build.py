#!/usr/bin/env python3
"""Sound design for "12 jam demi sebuah impian": the user's music ("TOGETHER" by rexlambo, supplied as free to use) kept under
the voice, plus real CC0 / CC BY recordings (Openverse / Freesound) placed on the picture's cue times."""
import json, glob
def F(n): return glob.glob(f'audio/real/src/{n}.*')[0]
S = {}
def smp(name, src, start=0, end=None, **kw):
    d = {'file': F(src), 'start': start, **kw}
    if end is not None: d['end'] = end
    d.setdefault('norm_peak_db', -3); S[name] = d
smp('alarm', 'alarm', 0, 1.9, fade_out=0.15); smp('vibrate', 'vibrate', 0, 1.8, fade_out=0.2)
smp('ping', 'ping', 0, 0.17); smp('ping2', 'ping2', 0, 1.4, fade_out=0.3); smp('click', 'click', 0, 0.16)
smp('whoosh', 'whoosh', fade_out=0.05); smp('whoosh2', 'whoosh2', fade_out=0.05); smp('deepwhoosh', 'deepwhoosh', fade_out=0.4)
smp('pop', 'pop', 0, 0.6, fade_out=0.1); smp('keys', 'keys', 0, 2.0, fade_out=0.3); smp('coins', 'coins', 0, 0.44); smp('money', 'money', 0.5, 5.5, fade_out=0.4, norm_peak_db=-6)
smp('glitter', 'glitter', 0, 3.0, fade_out=0.8); smp('glimmer', 'glimmer', 0, 3.5, fade_out=1.0); smp('chime', 'chime', 0.9, 5.0, fade_out=1.2)
smp('kick', 'kick', 2.2, 7.0, fade_out=0.4); smp('idle', 'idle', 2, 8, fade_in=0.1, fade_out=0.3); smp('passby', 'passby', 2.0, 9.0, fade_in=0.3, fade_out=0.6)
smp('carpass', 'carpass', 0, 5.4, fade_out=0.5); smp('horn', 'horn', 0, 2.0, fade_out=0.2); smp('skid', 'skid', 0, 3.0, fade_out=0.6)
smp('knock', 'knock', 0, 1.9, fade_out=0.2); smp('slam', 'slam', 0, 1.69, fade_out=0.3); smp('thud', 'heavy_thud', 0.6, 2.2, fade_out=0.4)
smp('thunder', 'thunder', 0, 9.0, fade_out=2.0); smp('thunder2', 'thunder2', 0, 2.79, fade_out=0.6)
smp('tick', 'tick', 0, 3.3, pitch=6, fade_out=0.3); smp('gulp', 'gulp', 0, 1.6, fade_out=0.2); smp('rustle', 'bag_rustle', 8.0, 9.2, fade_out=0.2, norm_peak_db=-6)
smp('scratch', 'scratch', 0.2, 1.88, fade_out=0.2); smp('boom', 'boom', 0, 6.0, fade_out=1.5); smp('heart', 'heartbeat', 0, 3.6, fade_out=0.3)
P = []
def at(t, s, g=0, pan=0, align='attack', bus='sfx'): P.append({'sample': s, 'at': round(t, 3), 'gain_db': g, 'pan': pan, 'align': align, 'bus': bus})
# morning
at(4.32, 'alarm', -4); at(4.32, 'vibrate', -8); at(6.2, 'rustle', -10)
at(8.55, 'whoosh2', -8); at(10.25, 'whoosh2', -9)
at(13.3, 'pop', -8); at(13.32, 'glitter', -12); at(14.6, 'keys', -8, 0.3); at(15.2, 'coins', -8)
at(17.45, 'click', -6); at(18.25, 'chime', -6); at(18.3, 'boom', -12)
at(19.7, 'kick', -9, 0, 'start'); at(22.5, 'ping2', -4); at(24.8, 'click', -4)
# work + traffic
at(25.9, 'idle', -10, 0, 'start'); at(27.35, 'passby', -4, 0.2, 'start'); at(28.6, 'carpass', -8, -0.4, 'start'); at(30.4, 'horn', -10, 0.4)
at(32.4, 'tick', -6, 0, 'start'); at(33.6, 'tick', -7, 0, 'start')
for i, t in enumerate([35.85, 36.35, 36.85, 37.35]): at(t, 'ping', -6 + i, 0.1 * i)
at(35.7, 'vibrate', -10)
# scolded
at(41.0, 'knock', -3); at(42.6, 'click', -10); at(43.2, 'pop', -8); at(45.1, 'pop', -9)
at(48.95, 'slam', -1); at(48.97, 'thud', -6)
at(51.8, 'ping2', -10); at(54.2, 'whoosh2', -14); at(55.3, 'whoosh', -8)
# weather
at(55.4, 'deepwhoosh', -6); at(56.6, 'thunder2', -8)
at(59.0, 'whoosh', -6); at(59.1, 'glitter', -16)
at(60.08, 'thunder', -2); at(60.5, 'passby', -8, 0, 'start'); at(62.7, 'thunder2', -4)
at(64.7, 'carpass', -5, -0.3, 'start'); at(64.9, 'horn', -7, -0.2); at(65.0, 'skid', -6, 0.1); at(65.05, 'boom', -10); at(65.9, 'heart', -6)
at(69.0, 'rustle', -11)
# lunch
at(74.8, 'rustle', -6); at(77.7, 'rustle', -12); at(80.5, 'gulp', -6)
at(83.35, 'ping2', -3); at(84.9, 'rustle', -9); at(86.2, 'kick', -10, 0.4, 'start')
# hours / pain / dream
at(88.0, 'deepwhoosh', -5); at(90.6, 'deepwhoosh', -6); at(92.45, 'deepwhoosh', -6); at(88.1, 'passby', -10, 0, 'start'); at(89.0, 'tick', -10, 0, 'start'); at(91.6, 'tick', -10, 0, 'start')
at(93.9, 'heart', -6); at(95.5, 'heart', -7); at(97.4, 'heart', -7)
at(102.5, 'glimmer', -8); at(106.0, 'chime', -6)
# evening + last order
at(108.3, 'coins', -8); at(112.4, 'ping2', -3); at(115.0, 'click', -4)
at(116.4, 'passby', -8, 0, 'start'); at(121.4, 'rustle', -8)
# done, money, hope
at(126.6, 'keys', -8); at(128.6, 'click', -10); at(133.2, 'money', -9, 0, 'start'); at(136.15, 'coins', -6); at(136.7, 'coins', -7); at(137.5, 'coins', -7); at(138.65, 'coins', -6)
at(143.6, 'glimmer', -6)
# home, the twist
at(152.0, 'pop', -8); at(154.6, 'pop', -8)
at(157.45, 'heart', -2); at(158.35, 'whoosh2', -4)
at(158.7, 'scratch', 0); at(160.95, 'boom', -2); at(160.97, 'glitter', -6); at(161.5, 'chime', -4); at(161.55, 'coins', -6)
at(163.0, 'boom', -6); at(163.05, 'glitter', -6); at(164.2, 'glimmer', -6)
at(171.3, 'whoosh', -6); at(171.35, 'ping2', -6); at(173.0, 'ping', -4); at(173.05, 'scratch', -8)
at(175.85, 'alarm', -6); at(175.85, 'vibrate', -10); at(178.3, 'boom', -4); at(178.32, 'glitter', -6)
at(181.0, 'kick', -8, 0, 'start'); at(183.0, 'passby', -10, 0, 'start')
AMB = [
    {'file': F('city'), 'src_start': 2, 'src_end': 58, 'at': 0, 'until': 4.4, 'fade_in': 0.8, 'fade_out': 0.3, 'gain_db': -4},
    {'file': F('city'), 'src_start': 5, 'src_end': 58, 'at': 19.65, 'until': 32.4, 'fade_in': 0.4, 'fade_out': 0.3, 'gain_db': 0},
    {'file': F('cafe'), 'src_start': 2, 'src_end': 36, 'at': 32.35, 'until': 35.65, 'fade_in': 0.1, 'fade_out': 0.2, 'gain_db': 0},
    {'file': F('city'), 'src_start': 20, 'src_end': 58, 'at': 38.3, 'until': 51.7, 'fade_in': 0.4, 'fade_out': 0.4, 'gain_db': -8},
    {'file': F('rainwind'), 'src_start': 1, 'src_end': 22, 'at': 55.3, 'until': 60.1, 'fade_in': 2.0, 'fade_out': 0.1, 'gain_db': -10},
    {'file': F('rain'), 'src_start': 2, 'src_end': 60, 'at': 60.05, 'until': 72.5, 'fade_in': 0.1, 'fade_out': 0.8, 'gain_db': 2},
    {'file': F('city'), 'src_start': 30, 'src_end': 58, 'at': 72.4, 'until': 88.0, 'fade_in': 0.4, 'fade_out': 0.4, 'gain_db': -8},
    {'file': F('city'), 'src_start': 8, 'src_end': 58, 'at': 88.0, 'until': 108.0, 'fade_in': 0.3, 'fade_out': 0.4, 'gain_db': -4},
    {'file': F('nightcity'), 'src_start': 2, 'src_end': 66, 'at': 116.3, 'until': 126.45, 'fade_in': 0.4, 'fade_out': 0.4, 'gain_db': 0},
    {'file': F('rain'), 'src_start': 20, 'src_end': 60, 'at': 116.3, 'until': 126.45, 'fade_in': 0.4, 'fade_out': 0.4, 'gain_db': -10},
    {'file': F('crickets'), 'src_start': 1, 'src_end': 34, 'at': 126.4, 'until': 146.45, 'fade_in': 0.6, 'fade_out': 0.6, 'gain_db': -2},
    {'file': F('nightcity'), 'src_start': 20, 'src_end': 66, 'at': 146.4, 'until': 157.3, 'fade_in': 0.6, 'fade_out': 0.2, 'gain_db': -8},
]
# the music: straight through the struggle, a hard stop at "Tetapi sebenarnya...", then the big section again for the skin
MUSIC = {'file': 'audio/music_src.mp3', 'gain_db': 0, 'segments': [
    {'src_from': 0.0, 'src_to': 157.4, 'at': 0.0, 'until': 157.4, 'fade_in': 0.5, 'fade_out': 0.25},
    {'src_from': 112.0, 'src_to': 145.0, 'at': 158.75, 'until': 186.44, 'fade_in': 0.05, 'fade_out': 3.0, 'gain_db': 2},
]}
D = {'duration': 186.44, 'samples': S, 'place': P, 'ambience': AMB, 'music': MUSIC,
     'buses': {'sfx': {'gain_db': -10}, 'amb': {'gain_db': -17}, 'music': {'gain_db': -17}},
     'voice': {'file': 'audio/vo.wav', 'gain_db': -1, 'duck': {'music': -13, 'sfx': -6, 'amb': -5}, 'duck_smooth': 0.3}}
json.dump(D, open('audio/sounddesign.json', 'w'), indent=1); print(len(S), 'samples,', len(P), 'placements')
