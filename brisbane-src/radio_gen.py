import random, numpy as np, subprocess, sys, os
import tinysoundfont as tsf
from scipy.signal import butter, lfilter
SR = 32000
SF = '/tmp/sf/package/GeneralUser.sf2'
# 和弦：根音（相对主音半音）+ 类型
Q = {'M': [0, 4, 7, 11], '7': [0, 4, 7, 10], 'm': [0, 3, 7, 10], '6': [0, 4, 7, 9], 'd': [0, 3, 6, 9]}
def ch(root, q): return (root % 12, q)
PROG = {  # 32 小节 AABA
 'jazz': [ch(0,'6'),ch(9,'7'),ch(2,'m'),ch(7,'7')]*2 + [ch(0,'6'),ch(0,'7'),ch(5,'6'),ch(5,'m'),ch(0,'6'),ch(7,'7'),ch(0,'6'),ch(7,'7')],
 'rag':  [ch(0,'M'),ch(0,'M'),ch(7,'7'),ch(7,'7'),ch(0,'M'),ch(0,'7'),ch(5,'M'),ch(5,'d'),ch(0,'M'),ch(9,'7'),ch(2,'7'),ch(7,'7')],
 'swing':[ch(0,'6'),ch(9,'m'),ch(2,'m'),ch(7,'7'),ch(4,'m'),ch(9,'7'),ch(2,'m'),ch(7,'7')],
 'blues':[ch(0,'7'),ch(5,'7'),ch(0,'7'),ch(0,'7'),ch(5,'7'),ch(5,'7'),ch(0,'7'),ch(9,'7'),ch(2,'m'),ch(7,'7'),ch(0,'7'),ch(7,'7')],
 'waltz':[ch(0,'M'),ch(0,'M'),ch(7,'7'),ch(7,'7'),ch(7,'7'),ch(7,'7'),ch(0,'M'),ch(0,'M'),ch(0,'M'),ch(0,'7'),ch(5,'M'),ch(5,'M'),ch(0,'M'),ch(7,'7'),ch(0,'M'),ch(0,'M')]}
def song(style, key, bpm, seed, choruses, leads):
    rnd = random.Random(seed); ev = []; beat = 60 / bpm
    prog = PROG[style]; bars = prog * choruses; bpb = 3 if style == 'waltz' else 4
    def n(t, ch_, k, v, d): ev.append((t, 0, ch_, k, v)); ev.append((t + d, 1, ch_, k, 0))
    sw = lambda i: (i // 2) * beat + ((i % 2) * beat * (2 / 3 if style != 'rag' else .5))
    # 旋律动机
    motifs = {}
    def motif(sec):
        if sec not in motifs:
            m = []; pos = 0
            while pos < bpb * 2 * 2:  # 两小节，八分音符格
                ln = rnd.choice([1, 1, 2, 2, 3, 4]) if style != 'rag' else rnd.choice([1, 1, 1, 2])
                m.append((pos, ln, rnd.choice([0, 1, 2, 3, 2, 1, 4, -1]), rnd.random() < .12)); pos += ln
            motifs[sec] = m
        return motifs[sec]
    for bi, (root, q) in enumerate(bars):
        t0 = bi * bpb * beat; R = 48 + key + root; tones = Q[q]
        inchorus = bi % len(prog); chorus = bi // len(prog)
        # 节奏组
        if style in ('jazz',):
            for b in range(4):
                if b % 2 == 0: n(t0 + b * beat, 1, R - 12 + (0 if b == 0 else 7), 92, beat * .9)  # 大号
                for k in tones[:3]: n(t0 + b * beat, 2, R + 12 + k, 58 if b % 2 else 48, beat * .3)  # 班卓
        elif style == 'rag':
            for b in range(4):
                if b % 2 == 0: n(t0 + b * beat, 1, R - 12 + (0 if (b == 0) else 7), 85, beat * .7); n(t0 + b * beat, 1, R + (0 if (b == 0) else 7), 70, beat * .7)
                else: [n(t0 + b * beat, 1, R + 12 + k, 62, beat * .5) for k in tones[:3]]
        elif style in ('swing', 'blues'):
            walk = [R - 12, R - 12 + tones[1], R - 12 + 7, R - 12 + rnd.choice([9, 10, 11, -1])]
            for b in range(4): n(t0 + b * beat, 1, walk[b], 88, beat * .9)
            for b in (1, 3): [n(t0 + b * beat, 2, R + 12 + k, 50, beat * .4) for k in tones]
        elif style == 'waltz':
            n(t0, 1, R - 12, 80, beat * 1.5); [n(t0 + b * beat, 2, R + 12 + k, 45, beat * .6) for b in (1, 2) for k in tones[:3]]
        # 鼓
        if style != 'rag' and style != 'waltz':
            for b in range(4):
                n(t0 + b * beat, 9, 51 if style == 'swing' else 42, 50, .1)
                if b % 2: n(t0 + b * beat, 9, 38, 34, .1); n(t0 + sw(b * 2 + 1), 9, 51 if style == 'swing' else 42, 38, .1)
                if b == 0: n(t0, 9, 35, 50, .1)
        # 旋律
        sec = 'B' if (style == 'jazz' and 16 <= inchorus < 24) else 'A'
        lead = leads[chorus % len(leads)]
        if style == 'waltz': sec = 'A' if inchorus < 8 else 'B'
        m = motif(sec + str(inchorus % 2 if style != 'waltz' else 0)) if bi % 2 == 0 else motif(sec + 'b')
        for pos, ln, deg, rest in m:
            bar_off = (pos // (bpb * 2)); p = pos % (bpb * 2)
            if bar_off != 0: continue
            if rest: continue
            # 即兴：后几轮更多变化
            if chorus > 0 and rnd.random() < .35: deg = rnd.choice([0, 1, 2, 3, 4, -1])
            scale = [0, 2, 4, 5, 7, 9, 11] if q in ('M', '6', '7') else [0, 2, 3, 5, 7, 9, 10]
            k = R + 12 + (tones[deg % len(tones)] if deg >= 0 else scale[rnd.randrange(7)]) + (12 if deg == 4 else 0)
            t = t0 + sw(p); d = ln * beat / 2 * .92
            n(t, 0, k, rnd.randint(78, 104), d)
        for pos, ln, deg, rest in (m if bi % 2 == 1 else []):
            p = pos % (bpb * 2)
            if pos // (bpb * 2) != 1 or rest: continue
            k = R + 12 + tones[deg % len(tones)] + (12 if deg == 4 else 0)
            n(t0 + sw(p), 0, k, rnd.randint(78, 104), ln * beat / 2 * .92)
    end = len(bars) * bpb * beat
    # 结尾和弦
    root, q = prog[0]; R = 48 + key + root
    for k in Q[q][:3]: n(end, 0, R + 12 + k, 90, beat * 3); n(end, 2, R + k, 70, beat * 3)
    n(end, 1, R - 12, 90, beat * 3)
    return sorted(ev), end + beat * 4

def render(ev, dur, progs):
    s = tsf.Synth(gain=-6, samplerate=SR); sid = s.sfload(SF)
    for chn, p in progs.items(): s.program_select(chn, sid, 0, p)
    s.program_select(9, sid, 128, 0, True)
    out = []; t = 0.0
    for (te, off, chn, k, v) in ev:
        if te > t:
            ns = int((te - t) * SR)
            if ns > 0: out.append(np.frombuffer(s.generate(ns), dtype=np.float32).copy())
            t += ns / SR
        if off: s.noteoff(chn, k)
        else: s.noteon(chn, k, v)
    ns = int(max(0, dur - t) * SR); out.append(np.frombuffer(s.generate(ns), dtype=np.float32).copy())
    a = np.concatenate(out).reshape(-1, 2).mean(1)
    return a

def oldradio(a, seed, era='am'):
    r = np.random.default_rng(seed)
    b, c = butter(2, [260 / (SR / 2), (3200 if era == 'am' else 4200) / (SR / 2)], 'band'); a = lfilter(b, c, a)
    a = a / (np.abs(a).max() + 1e-9)
    a = np.tanh(a * 1.6) / np.tanh(1.6)
    # 轻微抖动（wow）
    tt = np.arange(len(a)) / SR; idx = np.clip(np.arange(len(a)) + (np.sin(2 * np.pi * .55 * tt) * SR * .0012), 0, len(a) - 1)
    a = np.interp(idx, np.arange(len(a)), a)
    hiss = r.normal(0, .012, len(a)); bh, ch_ = butter(1, 1500 / (SR / 2), 'high'); hiss = lfilter(bh, ch_, hiss)
    crack = np.zeros(len(a)); pos = r.integers(0, len(a), int(len(a) / SR * 9)); crack[pos] = r.normal(0, .25, len(pos)); bc, cc = butter(1, 2500 / (SR / 2), 'high'); crack = lfilter(bc, cc, crack)
    a = a * .78 + hiss + crack
    fade = int(SR * .4); a[:fade] *= np.linspace(0, 1, fade); a[-fade:] *= np.linspace(1, 0, fade)
    return (a / (np.abs(a).max() + 1e-9) * .85).astype(np.float32)

def save(a, path):
    raw = path + '.f32'; a.tofile(raw)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', raw, '-ac', '1', '-ar', '22050', '-b:a', '40k', path], check=True); os.remove(raw)

TRACKS = [  # 文件名, 风格, 调, bpm, 种子, 轮数, 主奏乐器序列, 声部音色
 ('jazz1', 'jazz', 3, 186, 11, 4, ['tp', 'cl'], {0: 56, 1: 58, 2: 105}),
 ('jazz2', 'jazz', 5, 172, 23, 4, ['cl', 'tp'], {0: 71, 1: 58, 2: 105}),
 ('jazz3', 'jazz', 10, 196, 37, 4, ['tb', 'cl'], {0: 57, 1: 58, 2: 105}),
 ('rag1', 'rag', 0, 98, 41, 3, ['p'], {0: 0, 1: 0, 2: 0}),
 ('rag2', 'rag', 7, 104, 53, 3, ['p'], {0: 0, 1: 0, 2: 0}),
 ('rag3', 'rag', 5, 94, 67, 3, ['p'], {0: 0, 1: 0, 2: 0}),
 ('swing1', 'swing', 3, 150, 71, 6, ['sx'], {0: 65, 1: 32, 2: 0}),
 ('swing2', 'blues', 10, 132, 83, 3, ['tp'], {0: 56, 1: 32, 2: 0}),
 ('swing3', 'swing', 8, 160, 97, 6, ['cl'], {0: 71, 1: 32, 2: 0}),
 ('waltz1', 'waltz', 7, 150, 101, 3, ['vn'], {0: 40, 1: 32, 2: 0}),
 ('waltz2', 'waltz', 2, 140, 113, 3, ['acc'], {0: 21, 1: 32, 2: 0})]
os.makedirs('/tmp/radio/out', exist_ok=True)
for name, st, key, bpm, seed, cho, leads, progs in TRACKS:
    ev, dur = song(st, key, bpm, seed, cho, leads)
    a = render(ev, dur, progs); a = oldradio(a, seed, 'am' if st != 'swing' and st != 'blues' else 'fm')
    save(a, f'/tmp/radio/out/{name}.mp3'); print(name, round(dur, 1), 's')
