# يولّد المؤثرات الصوتية في public/sfx: خلفية، ووش، نقرة، رنين، كشف، صعود
import math, random, struct, wave, os

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "public", "sfx")
os.makedirs(OUT, exist_ok=True)
random.seed(3)

def save(name, L, R=None):
    R = R or L
    peak = max(max(abs(x) for x in L), max(abs(x) for x in R), 1e-9)
    g = min(1.0, 0.9 / peak)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<hh", int(a * g * 32767), int(b * g * 32767)) for a, b in zip(L, R)))

def env(t, a, d):  # هجوم سريع ثم تلاشٍ أسي
    return min(1.0, t / a) * math.exp(-d * t)

# خلفية غامضة 48 ثانية: أكوردات منخفضة + نبض خفيف + لمعات
def pad():
    dur = 48; n = dur * SR
    chords = [[55, 110, 164.81, 261.63], [49, 98, 146.83, 246.94], [43.65, 87.31, 130.81, 220], [49, 98, 146.83, 233.08]]
    L = [0.0] * n; R = [0.0] * n
    for i in range(n):
        t = i / SR
        ci = int(t / 6) % 4; nx = (ci + 1) % 4; x = (t % 6) / 6; m = max(0, (x - .75) / .25)
        s = 0
        for k, (a, b) in enumerate(zip(chords[ci], chords[nx])):
            f = a * (1 - m) + b * m
            s += math.sin(2 * math.pi * f * t + k * 1.3) * (1.0 if k < 2 else 0.45)
        beat = t % 0.75
        kick = math.sin(2 * math.pi * (50 + 80 * math.exp(-30 * beat)) * beat) * math.exp(-9 * beat) * 0.9
        e = min(1, t / 1.5) * min(1, (dur - t) / 2)
        v = (s * 0.05 + kick * 0.16) * e
        L[i] = v; R[i] = v
    # لمعات عشوائية في الخلفية
    for _ in range(40):
        t0 = random.uniform(1, dur - 3); f = random.choice([1318.5, 1567.98, 1975.5, 2093]); p = random.uniform(-.7, .7)
        for j in range(int(1.2 * SR)):
            t = j / SR; v = math.sin(2 * math.pi * f * t) * env(t, .005, 4) * 0.025
            i = int(t0 * SR) + j
            if i < n: L[i] += v * (1 - p); R[i] += v * (1 + p)
    save("pad.wav", L, R)

def whoosh():
    n = int(0.8 * SR); L = []; R = []; y = 0
    for j in range(n):
        x = j / n; a = math.sin(math.pi * x) ** 2; k = 0.01 + 0.3 * x ** 1.5
        y += k * (random.uniform(-1, 1) - y)
        L.append(y * a * (1.2 - x)); R.append(y * a * (0.2 + x))
    save("whoosh.wav", L, R)

def pop():
    n = int(0.25 * SR); L = []
    for j in range(n):
        t = j / SR; f = 500 + 900 * math.exp(-40 * t)
        L.append(math.sin(2 * math.pi * f * t) * env(t, .002, 20))
    save("pop.wav", L)

def blip():
    n = int(0.12 * SR); L = []
    for j in range(n):
        t = j / SR
        L.append((math.sin(2 * math.pi * 1500 * t) + .4 * math.sin(2 * math.pi * 3000 * t)) * env(t, .002, 45))
    save("blip.wav", L)

def chime():
    n = int(1.6 * SR); L = [0.0] * n
    for k, f in enumerate([880, 1108.73, 1318.51, 1760]):
        o = int(k * 0.06 * SR)
        for j in range(n - o):
            t = j / SR; L[o + j] += math.sin(2 * math.pi * f * t) * env(t, .003, 3.5) * (0.5 if k == 3 else 1)
    save("chime.wav", L)

def reveal():
    n = int(3.0 * SR); L = [0.0] * n; R = [0.0] * n
    notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99]
    for k, f in enumerate(notes):
        o = int(k * 0.07 * SR)
        for j in range(n - o):
            t = j / SR; v = (math.sin(2 * math.pi * f * t) + .3 * math.sin(4 * math.pi * f * t)) * env(t, .004, 1.6)
            p = (k / 5 - .5) * .8
            L[o + j] += v * (1 - p); R[o + j] += v * (1 + p)
    y = 0  # ضربة منخفضة
    for j in range(int(1.2 * SR)):
        t = j / SR; v = math.sin(2 * math.pi * (45 + 60 * math.exp(-12 * t)) * t) * env(t, .002, 3) * 2.2
        L[j] += v; R[j] += v
    save("reveal.wav", L, R)

def riser():
    n = int(1.5 * SR); L = []; y = 0
    for j in range(n):
        x = j / n; t = j / SR; f = 200 + 1400 * x * x
        y += (0.02 + .4 * x) * (random.uniform(-1, 1) - y)
        L.append((math.sin(2 * math.pi * f * t) * .3 + y * .7) * x ** 2)
    save("riser.wav", L)

def draw():  # صوت رسم الخط/السهم
    n = int(0.6 * SR); L = []; y = 0
    for j in range(n):
        x = j / n; y += 0.15 * (random.uniform(-1, 1) - y)
        L.append((y + .3 * math.sin(2 * math.pi * (600 + 900 * x) * j / SR)) * math.sin(math.pi * x) * .6)
    save("draw.wav", L)

for f in (pad, whoosh, pop, blip, chime, reveal, riser, draw): f()
print("sfx:", sorted(os.listdir(OUT)))
