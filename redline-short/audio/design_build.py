# Writes audio/sounddesign.json: the real-recording sound design for "Redline on day one".
# Every sound is a trimmed CC0 / CC BY recording (audio/real/manifest.json); cue times come from the shot table in src/shots.js.
#   python audio/design_build.py && python tools/realmix.py audio/sounddesign.json
import json, glob

F = {k: glob.glob(f'audio/real/src/fs-{k}_*')[0] for k in [
    '202809', '361403', '361404', '107228', '119455', '368214', '71737', '431320', '457972', '390324', '448393',
    '60007', '60026', '351256', '52199', '353124', '237406', '387349', '157300', '446128', '486295', '699231',
    '607925', '451173', '614867', '521873', '97978', '479293', '233699']}
S, P, AMB = {}, [], []

def smp(name, k, start, end, **o): S[name] = {'file': F[k], 'start': start, 'end': end, **o}
def at(name, t, gain=0, align='attack', **o): P.append({'sample': name, 'at': t, 'gain_db': gain, 'align': align, **o})
def bed(k, s0, s1, a, b, gain=0, fi=0.05, fo=0.08, bus='amb', **o): AMB.append({'file': F[k], 'src_start': s0, 'src_end': s1, 'at': a, 'until': b, 'gain_db': gain, 'fade_in': fi, 'fade_out': fo, 'bus': bus, **o})
def chop(dur, hz=9.0, low=-14):                       # rev-limiter cut: the ignition cuts ~9 times a second
    pts, t = [], 0.0
    while t < dur: pts += [[t, 0], [t + 0.55 / hz, 0], [t + 0.6 / hz, low], [t + 0.95 / hz, low]]; t += 1 / hz
    return pts

# --- engines: a 250 cc single (Honda kickstart + rev, CC0) is Amir's bike; sportsbike flybys for the screaming top end ---
smp('en.idle', '202809', 7.6, 13.4, eq={'lp': 6000})
smp('en.rev', '202809', 3.2, 4.7, fade_out=0.15)                                   # one throttle blip
smp('en.revup', '202809', 2.9, 4.0, glide=[-2, 5], fade_out=0.05)                  # needle sweeping to the red
smp('en.top', '361404', 6.1, 7.4, eq={'hp': 120})                                  # screaming top end
smp('en.limiter', '361404', 6.1, 7.7, env=chop(1.6), eq={'hp': 120})
smp('en.limiter2', '361404', 6.1, 7.7, env=chop(1.6, 8.5, -16), eq={'hp': 120})
smp('en.launch', '368214', 3.4, 5.75, fade_out=0.12)                               # rising pass: the launch
smp('en.cruise', '368214', 0.2, 1.2, eq={'lp': 3500})
smp('en.fast', '368214', 4.4, 6.6, fade_out=0.3)
smp('en.scream', '361403', 5.15, 6.25, eq={'hp': 120}, fade_out=0.06)
smp('en.strain', '202809', 2.6, 4.75, glide=[0, 4], fade_out=0.02)                  # straining hot engine, cut dead on the seize
# --- foley / sfx ---
smp('fx.keys', '390324', 0.0, 1.3, fade_out=0.2)
smp('fx.visor', '448393', 0.3, 0.75, mono=True)
smp('fx.pop1', '97978', 0.0, 0.32, mono=True); smp('fx.pop2', '97978', 0.72, 1.05, mono=True); smp('fx.pop3', '97978', 1.48, 1.8, mono=True)
smp('fx.swipe', '60007', 0.0, 0.45); smp('fx.swosh', '60026', 0.0, 0.49)
smp('fx.deep', '351256', 0.15, 1.9, fade_out=0.4)
smp('fx.slam', '446128', 0.0, 0.5, pitch=-7, norm_peak_db=-3)
smp('fx.seal', '446128', 0.0, 0.5, pitch=-14, eq={'lp': 2500}, norm_peak_db=-6)
for i, s in enumerate([0.0, 1.22, 2.22, 3.22, 4.22, 5.47, 6.72]):
    smp(f'fx.scrape{i}', '52199', s, s + 0.45, eq={'hp': 400}, fade_out=0.08)
smp('fx.crush', '387349', 0.2, 1.4, fade_out=0.3, norm_peak_db=-1)
smp('fx.can', '157300', 0.45, 1.6, fade_out=0.25)
smp('fx.clank', '446128', 0.0, 0.5, pitch=-3, norm_peak_db=-1)
smp('fx.clanks', '486295', 6.9, 7.9, norm_peak_db=-4, fade_out=0.2)
smp('fx.hiss', '479293', 0.3, 2.0, fade_in=0.15, fade_out=0.3)
smp('fx.match', '237406', 0.0, 1.0, fade_out=0.25)
smp('fx.cough1', '457972', 0.0, 0.7, mono=True, fade_out=0.08); smp('fx.cough2', '457972', 2.0, 2.85, mono=True, fade_out=0.1)
smp('fx.bell', '431320', 0.0, 1.5, fade_out=0.3)
smp('fx.skid', '71737', 3.85, 5.3, fade_out=0.15)
smp('fx.chirp', '71737', 4.0, 4.35, fade_out=0.08)
smp('fx.pour', '699231', 2.0, 4.7, fade_in=0.1, fade_out=0.4)
smp('fx.glimmer', '521873', 0.0, 3.0, fade_out=0.6, norm_peak_db=-6)
smp('fx.glitter', '614867', 13.5, 16.2, fade_in=0.2, fade_out=0.6, norm_peak_db=-6)

# 1-2 hook: idle, a blip on "VRRRM", the needle sweeps to the red and hits the limiter
bed('202809', 7.6, 13.4, 0.0, 1.95, -6, fi=0.01, fo=0.06, bus='sfx')
at('en.rev', 0.8, -10); at('fx.swipe', 1.9, -8, 'peak')
at('en.revup', 1.95, -5, 'start'); at('en.limiter', 2.72, -6, 'start')
# 3-5 dealer: the bike ticks over behind them, keys, the two pop-ups, the visor snap
bed('202809', 7.6, 13.4, 3.76, 11.52, -17, fi=0.02, fo=0.05, bus='sfx')
at('fx.keys', 4.85, -8); at('fx.pop1', 7.76, -6); at('fx.pop2', 8.72, -6); at('fx.visor', 10.98, -3)
# 6-7 launch + the needle slams into the red
at('fx.chirp', 11.56, -10); at('en.launch', 11.52, -10, 'start'); at('fx.swosh', 11.6, -10, 'peak')
at('en.top', 13.52, -9, 'start'); at('fx.slam', 14.16, -6); at('en.limiter2', 14.55, -8, 'start')
# 8 inside the engine: slow mechanical chug, a whoosh in, the rings glint
at('fx.deep', 15.2, -6, 'peak'); bed('202809', 7.6, 13.4, 15.2, 18.3, -12, fi=0.2, fo=0.1, bus='sfx', pitch=-5, eq={'lp': 1600})
at('fx.glimmer', 17.3, -12, 'start')
# 9-11 macro: dive, peaks glint, ring passes scrape, the seal, a gentle ride, polished
at('fx.deep', 18.3, -8, 'peak'); at('fx.glimmer', 20.12, -13, 'start')
at('fx.scrape1', 21.75, -12); at('fx.scrape3', 22.95, -13); at('fx.scrape5', 23.6, -16); at('fx.seal', 23.85, -8)
bed('368214', 0.2, 1.8, 24.64, 25.44, -8, fi=0.02, fo=0.05, bus='sfx', eq={'lp': 3500})
at('fx.glitter', 25.5, -10, 'start'); at('fx.glimmer', 26.0, -10, 'start')
# 12 the limit: screaming engine, then the rings scrape hundreds of times a second (a dense scrape run, rising)
at('en.scream', 27.12, -6, 'start')
bed('361404', 6.2, 7.0, 28.08, 34.4, -18, fi=0.15, fo=0.05, bus='sfx', eq={'hp': 150, 'lp': 2600})
t, i = 28.12, 0
while t < 34.3:
    k = (t - 28.12) / 6.2
    at(f'fx.scrape{i % 7}', round(t, 3), round(-20 + 10 * k, 1), pitch=round(((i * 37) % 5 - 2) * 0.5, 2)); t += 0.15; i += 1
# 13 heat builds, the peaks tear off
bed('353124', 2.0, 9.0, 31.04, 34.4, -10, fi=1.4, fo=0.05, bus='sfx')
at('fx.crush', 33.68, -5); at('fx.can', 33.75, -8); at('fx.glitter', 33.75, -14, 'start')
# 14-16 limiter bounce, "feels totally fine", the question
at('en.limiter', 34.4, -7, 'start'); at('fx.swipe', 36.0, -10, 'peak'); at('en.fast', 36.75, -11, 'peak')
bed('202809', 7.6, 13.4, 37.68, 39.12, -18, fi=0.05, fo=0.05, bus='sfx'); at('fx.pop3', 37.9, -6)
# 17-19 rough engine, blow-by hiss, oil burning, the cough
bed('119455', 1.0, 18.0, 39.12, 43.52, -15, fi=0.05, fo=0.05, bus='sfx', pitch=-3, eq={'lp': 3000})
at('fx.hiss', 41.12, -11, 'start'); at('fx.match', 42.64, -9, 'start')
bed('107228', 14.0, 22.0, 43.52, 46.56, -12, fi=0.05, fo=0.05, bus='sfx', eq={'lp': 2200})
at('fx.cough1', 43.75, -9); at('fx.cough2', 44.15, -14)
at('fx.bell', 45.4, -5)
# 21-22 hot, swells, grabs: the engine strains and stops dead, metal clanks; the rear wheel locks
at('en.strain', 46.56, -12, 'start'); bed('353124', 2.0, 6.0, 46.7, 48.72, -14, fi=0.8, fo=0.05, bus='sfx')
at('fx.scrape6', 48.66, -6); at('fx.clank', 48.72, -4); at('fx.clanks', 48.8, -10)
at('fx.skid', 49.92, 0)
# 23-24 the first oil change: the pour, then glitter
at('fx.pour', 51.3, -7, 'start'); at('fx.glitter', 53.6, -5, 'start'); at('fx.glimmer', 54.7, -8, 'start')

# --- ambience beds, cut with the picture ---
ROAD = [(0.0, 15.2), (24.64, 25.44), (27.12, 28.08), (34.4, 39.12), (43.52, 46.56), (49.92, 51.2)]
GAR = [(15.2, 18.3), (39.12, 43.52), (46.56, 49.92), (51.2, 55.7)]
MAC = [(18.3, 24.64), (25.44, 27.12), (28.08, 34.4)]
for a, b in ROAD: bed('607925', 9.0, 40.0, a, b, 4, fi=0.03, fo=0.05, eq={'hp': 250})
for a, b in GAR: bed('451173', 1.0, 36.0, a, b, -2, fi=0.03, fo=0.05)
for a, b in MAC: bed('451173', 1.0, 36.0, a, b, -12, fi=0.2, fo=0.05, eq={'lp': 900})

# --- music: one CC0 track (140 BPM, 12 bars; bars 1-2 bass only, bars 3-12 the groove), looped at bar lines ---
BAR = 60 / 140 * 4
music = {'file': F['233699'], 'gain_db': 0, 'segments': [
    {'label': 'groove under the setup', 'src_from': 2 * BAR, 'src_to': 12 * BAR, 'at': 0.0, 'until': 15.25, 'fade_in': 0.01, 'fade_out': 0.25},
    {'label': 'bass only under the mechanism', 'src_from': 0.0, 'src_to': 2 * BAR, 'at': 18.3, 'until': 27.1, 'fade_in': 0.3, 'fade_out': 0.1},
    {'label': 'groove back for "feels totally fine"', 'src_from': 2 * BAR, 'src_to': 12 * BAR, 'at': 36.0, 'until': 37.7, 'fade_in': 0.01, 'fade_out': 0.15},
    {'label': 'bass only under the consequences', 'src_from': 0.0, 'src_to': 2 * BAR, 'at': 39.12, 'until': 46.6, 'fade_in': 0.2, 'fade_out': 0.1},
    {'label': 'groove into the payoff, rings out', 'src_from': 2 * BAR, 'src_to': 12 * BAR, 'at': 51.2, 'until': 55.7, 'fade_in': 0.01, 'fade_out': 0.6},
]}
D = {'duration': 55.7, 'samples': S, 'place': P, 'ambience': AMB, 'music': music,
     'buses': {'sfx': {'gain_db': -8}, 'amb': {'gain_db': -12}, 'music': {'gain_db': -14}},
     'voice': {'file': 'audio/vo.wav', 'gain_db': -1, 'duck': {'music': -8, 'sfx': -6, 'amb': -4}}}
json.dump(D, open('audio/sounddesign.json', 'w'), indent=1)
print(len(S), 'samples', len(P), 'placements', len(AMB), 'beds')
