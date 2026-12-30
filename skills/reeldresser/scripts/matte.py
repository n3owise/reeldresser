#!/usr/bin/env python3
"""Cut the speaker out of a video: full-colour RGBA WebP frames in colour/ + subject.json.

  matte.py VIDEO WORK [--engine auto|vision|rembg] [--box x,y,w,h] [--props keep|drop]

Engines: "vision" = Apple Vision (macOS), "rembg" = U-2-Net human + IS-Net (any OS, CPU).
Two masks per frame are combined: a person mask (soft edges) and a foreground mask (solid, sees
objects in front of the speaker such as a microphone). Assumes one speaker in one continuous shot.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, threading, time
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
FACES = 4                                                  # face slots per frame, same as in matte_mac.swift
cv2.setNumThreads(2)


# ---------- input ----------
def probe(video):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-show_format",
                        "-of", "json", str(video)], capture_output=True, text=True)
    if r.returncode or not json.loads(r.stdout or "{}").get("streams"):
        sys.exit(f"Cannot read a video stream from {video}\n{r.stderr.strip()}")
    j = json.loads(r.stdout)
    s = j["streams"][0]

    def rate(k):
        a, _, b = s.get(k, "0/0").partition("/")
        return float(a) / float(b) if b and float(b) else 0.0
    fps = rate("avg_frame_rate") or rate("r_frame_rate") or 25.0
    w, h = s["width"], s["height"]
    rot = next((int(d["rotation"]) for d in s.get("side_data_list", []) if "rotation" in d), 0)
    if abs(rot) % 180 == 90:
        w, h = h, w
    return dict(fps=round(fps, 6), width=w, height=h, duration=float(s.get("duration") or j["format"]["duration"]))


def frames(video, info, size):
    w, h = size
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-nostdin", "-i", str(video), "-map", "0:v:0", "-vf",
                          f"fps={info['fps']},scale={w}:{h}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "bgra", "-"],
                         stdout=subprocess.PIPE)
    try:
        while True:
            b = p.stdout.read(w * h * 4)
            if len(b) < w * h * 4:
                break
            yield np.frombuffer(b, np.uint8).reshape(h, w, 4)
    finally:
        p.stdout.close()
        p.kill()
        p.wait()


# ---------- segmentation engines: frame -> (person, foreground), uint8 ----------
class Vision:
    name = "vision"

    def __init__(self, size):
        src = HERE / "matte_mac.swift"
        exe = Path(tempfile.gettempdir()) / f"reeldresser-matte-{os.getuid()}-{int(src.stat().st_mtime)}"
        if not exe.exists():
            r = subprocess.run(["swiftc", "-O", str(src), "-o", str(exe)], capture_output=True, text=True)
            if r.returncode:
                raise RuntimeError("swiftc failed (install the Xcode command line tools: xcode-select --install)\n"
                                   + r.stderr[-800:])
        self.w, self.h = size
        self.faces = []                                    # per frame: x, y, w, h of every face found
        self.p = subprocess.Popen([str(exe), str(self.w), str(self.h)], stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def __call__(self, f):
        self.p.stdin.write(f.tobytes())
        self.p.stdin.flush()
        n = self.w * self.h
        b = self.p.stdout.read(2 * n)
        q = self.p.stdout.read(FACES * 16)
        if len(b) < 2 * n or len(q) < FACES * 16:
            raise RuntimeError("Apple Vision helper stopped")
        q = np.frombuffer(q, np.float32).reshape(FACES, 4)
        self.faces.append(q[q[:, 2] > 0])
        a = np.frombuffer(b, np.uint8).reshape(2, self.h, self.w)
        return a[0], a[1]

    def close(self):
        self.p.stdin.close()
        self.p.wait()


class Rembg:
    name = "rembg"

    def __init__(self, size, person="u2net_human_seg", front="isnet-general-use"):
        from rembg import new_session
        self.a, self.b = new_session(person), new_session(front)
        self.faces = []

    def __call__(self, f):
        im = Image.fromarray(cv2.cvtColor(f, cv2.COLOR_BGRA2RGB))
        return tuple(np.asarray(s.predict(im)[0].convert("L")) for s in (self.a, self.b))

    def close(self):
        pass


def make_engine(name, size):
    if name == "auto":
        name = "vision" if sys.platform == "darwin" and shutil.which("swiftc") else "rembg"
    if name == "vision":
        try:
            return Vision(size)
        except RuntimeError as e:
            print(f"{e}\nUsing rembg instead.", file=sys.stderr)
    return Rembg(size)


# ---------- helpers ----------
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def disk(r):
    r = max(1, int(round(r)))
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def blur(x, s):
    return cv2.GaussianBlur(x, (0, 0), s)


def norm_blur(x, w, s):
    """Blur of x counting only pixels with weight w; falls back to a wider blur where w is empty."""
    n = blur(w, s)
    wide = blur(x * w, s * 4) / (blur(w, s * 4) + 1e-4)
    return (blur(x * w, s) + wide * 1e-3) / (n + 1e-3)


def guided(I, p, r, eps):
    k = (2 * r + 1, 2 * r + 1)
    b = lambda x: cv2.blur(x, k)
    mi, mp = b(I), b(p)
    a = (b(I * p) - mi * mp) / (b(I * I) - mi * mi + eps)
    return b(a) * I + b(mp - a * mi)


def components(mask, core):
    """Connected parts of a boolean mask that overlap the core."""
    n, lab = cv2.connectedComponents(mask.astype(np.uint8), connectivity=8)
    keep = np.zeros(n, bool)
    keep[np.unique(lab[core & mask])] = True
    keep[0] = False
    return keep[lab]


def largest(mask):
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    if n < 2:
        return np.zeros_like(mask, bool)
    return lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))


def luma(f):
    return (f[..., 0] * .0722 + f[..., 1] * .7152 + f[..., 2] * .2126).astype(np.float32) / 255


def pack(a):
    return cv2.imencode(".png", a, [cv2.IMWRITE_PNG_COMPRESSION, 1])[1]


def unpack(b):
    return cv2.imdecode(b, 0)


# ---------- clip level analysis ----------
def analyse(masks, shape, box, props):
    H, W = shape
    sp, sf = np.zeros(shape, np.float32), np.zeros(shape, np.float32)
    for p, f in masks:
        sp += unpack(p) > 127
        sf += unpack(f) > 127
    sp /= len(masks)
    sf /= len(masks)
    roi = np.zeros(shape, bool)
    x, y, w, h = box or (0, 0, W, H)
    roi[y:y + h, x:x + w] = True
    core = largest((sp > .5) & roi)
    if core.sum() < .01 * W * H:
        sys.exit("No speaker found for most of the clip. Use a clip with one person in view, or pass --box x,y,w,h.")
    # Parts seen as foreground nearly all the time belong to the cutout (body in shadow, microphone).
    solid = components(((sf > .8) & roi) | core, core) if props == "keep" else core
    # Lowest line where the body still fills the width: hides table edges and ragged mask bottoms.
    rows = core.sum(1).astype(np.float32)
    ys = np.where(rows > 0)[0]
    top, bot = ys[0], ys[-1]
    if bot >= H - 3:
        cut = H
    else:
        low = rows[top + int((bot - top) * .6):bot + 1]
        ref = np.percentile(low, 80)
        cut = int(np.where(rows >= .9 * ref)[0][-1]) - max(2, round(.004 * H))
    # Objects in front of the speaker: foreground, but not person, most of the time. Thin leftovers are just
    # places the speaker moves through; averaging those over the clip would leave ghosts beside the head.
    prop = (solid & (sf - sp > .25)).astype(np.uint8)
    prop = cv2.morphologyEx(prop, cv2.MORPH_OPEN, disk(.012 * min(H, W)))
    prop = (cv2.dilate(prop, disk(.008 * min(H, W))) > 0) & solid & (sp < .75)
    return dict(core=core, solid=solid, prop=prop, sp=sp, sf=sf, roi=roi, cut=cut)


def base_alpha(p, f, A, k):
    """Mask of the main speaker for one frame, before edge refinement. k = frame height / 1080."""
    P, F = p.astype(np.float32) / 255, f.astype(np.float32) / 255
    P[~A["roi"]] = 0
    F[~A["roi"]] = 0
    core, solid = A["core"], A["solid"]
    ok = (F > .5)[core].mean() > .75                       # foreground mask is usable in this frame
    if ok:
        # Bridge gaps where an object (a microphone arm) crosses the speaker. Quarter size: big kernels are slow.
        q = cv2.resize((P > .5).astype(np.uint8), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
        q = cv2.morphologyEx(q, cv2.MORPH_CLOSE, disk(8 * k)).astype(np.float32)
        near = cv2.resize(q, P.shape[::-1], interpolation=cv2.INTER_LINEAR) > .5
        P = np.maximum(P * blur(cv2.dilate((F > .4).astype(np.float32), disk(3 * k)), 1.2 * k), F * (solid | near))
    # static objects in front: use the clip average
    P = np.maximum(P, smooth(A["sf"], .4, .9) * blur(A["prop"].astype(np.float32), 1 * k))
    P[~cv2.dilate(components(P > .3, core).astype(np.uint8), disk(3 * k)).astype(bool)] = 0
    # small holes
    inv = (P < .5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    small = st[:, cv2.CC_STAT_AREA] < 500 * k * k
    small[0] = False
    hole = small[lab]
    P[cv2.dilate(hole.astype(np.uint8), disk(2 * k)).astype(bool) & (cv2.blur(P, (9, 9)) > .3)] = 1
    return P


def background(lumas, alphas):
    """Per pixel median of the frames in which the speaker is not there; NaN where it is never seen."""
    out = np.full(lumas[0].shape, np.nan, np.float32)
    for y in range(0, out.shape[0], 64):
        v = np.stack([np.where(a[y:y + 64] < .5, np.sqrt(l[y:y + 64]), np.nan) for l, a in zip(lumas, alphas)])
        seen = np.isfinite(v).sum(0) >= max(3, len(lumas) // 5)
        out[y:y + 64][seen] = np.nanmedian(v[:, seen], 0)
    return out


def drop_static_spurs(L, P, plate, k):
    """Remove thin parts that stick out and look exactly like the empty set, e.g. a microphone arm that the
    segmentation adds in some frames. Fingers are thin too, but they do not match the empty set."""
    on = (P > .3).astype(np.uint8)
    q = cv2.resize(on, None, fx=.5, fy=.5, interpolation=cv2.INTER_NEAREST)
    q = cv2.dilate(cv2.morphologyEx(q, cv2.MORPH_OPEN, disk(7 * k)), disk(2 * k))
    thin = (on > 0) & (cv2.resize(q, P.shape[::-1], interpolation=cv2.INTER_NEAREST) == 0)
    n, lab, st, _ = cv2.connectedComponentsWithStats(thin.astype(np.uint8))
    big = st[:, cv2.CC_STAT_AREA] > 250 * k * k
    big[0] = False
    if not big.any():
        return P
    same = cv2.blur((np.nan_to_num(np.abs(np.sqrt(L) - plate), nan=1) < .04).astype(np.float32), (7, 7)) > .6
    bad = cv2.dilate((big[lab] & same).astype(np.uint8), disk(3 * k))
    return P * (1 - blur(bad.astype(np.float32), 1 * k))


def refine(L, P, k):
    """Fit the mask edge to the picture and recover the edge colour. Returns alpha, foreground luma."""
    lift = np.sqrt(L)
    a = smooth(P, .3, .85)
    g = np.clip(guided(lift, a, max(2, round(4 * k)), 4e-4), 0, 1)
    band = blur(cv2.dilate(a, disk(3 * k)) - cv2.erode(a, disk(5 * k)), 1.5 * k)
    a = a + (g - a) * np.clip(band * 1.5, 0, 1)
    hard = (a > .5).astype(np.uint8)
    inner = cv2.erode(hard, disk(6 * k)).astype(np.float32)
    outer = 1 - cv2.dilate(hard, disk(6 * k)).astype(np.float32)
    F, B = norm_blur(lift, inner, 5 * k), norm_blur(lift, outer, 5 * k)
    # Where speaker and background differ clearly, brightness decides the edge: no dark or light rim.
    d = F - B
    conf = smooth(np.abs(d), .15, .35) * (1 - inner) * (1 - outer)
    col = smooth((lift - B) / np.where(np.abs(d) < .05, .05, d), .15, .7)
    a = a * (1 - conf) + np.minimum(col, smooth(P, .02, .3)) * conf
    # Mask-only edges (dark hair on a dark wall) are tightened more: their blur is guesswork.
    a = smooth(a, .06, .94) * conf + smooth(a, .22, .86) * (1 - conf)
    # Drop matter that is not attached to something solid: ghosts, table edges, thin spurs.
    body = cv2.morphologyEx((a > .5).astype(np.uint8), cv2.MORPH_OPEN, disk(2 * k))
    a = a * blur(cv2.dilate(body, disk(5 * k)).astype(np.float32), 1 * k)
    # Pixels mixed with the background take the colour found just inside the edge.
    cover = np.clip((lift - B) / np.where(np.abs(d) < .05, .05, d), 0, 1)
    fg = lift + (F - lift) * conf * (1 - smooth(cover, .75, 1))
    return a, fg * fg


def temporal(a, L, others, flow):
    """Average alpha with motion compensated neighbours that show the same picture."""
    h, w = a.shape
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    small = lambda x: cv2.resize((np.sqrt(x) * 255).astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    me, acc, tot, warped, trust = small(L), a.copy(), np.ones_like(a), [a], np.ones_like(a)
    for b, M in others:
        v = cv2.resize(flow.calc(me, small(M), None), (w, h)) * 2
        mx, my = gx + v[..., 0], gy + v[..., 1]
        wb = cv2.remap(b, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        wm = cv2.remap(M, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        diff = blur(np.abs(np.sqrt(wm) - np.sqrt(L)), 2.5)
        t = np.exp(-(diff / .04) ** 2)
        acc += wb * t
        tot += t
        warped.append(wb)
        trust = np.minimum(trust, t)
    mean = acc / tot
    if len(warped) < 3:
        return mean
    # Where one frame disagrees with the other two, the majority wins; a mean would leave a ghost.
    v = np.stack(warped)
    return mean + (np.median(v, 0) - mean) * smooth(v.max(0) - v.min(0), .15, .4) * smooth(trust, .3, .7)


# ---------- grade ----------
def exposure(samples):
    """Gentle gamma that lifts dark footage; well exposed footage is left alone."""
    m = float(np.median(np.sqrt(np.concatenate(samples))))
    return float(np.clip(np.log(.52) / np.log(np.clip(m, .05, .95)), .8, 1))


def colour_grade(bgr, a, gamma, k):
    """Colour of the speaker. Edge pixels take the colour found just inside the edge, so no old background shows."""
    f = bgr.astype(np.float32)
    core = (a > .97).astype(np.float32)
    d = blur(core, 3 * k)[..., None]
    inside = blur(f * core[..., None], 3 * k) / np.maximum(d, 1e-3)
    t = np.where(d > .02, np.clip((a - .55) / .4, 0, 1)[..., None], 1)
    f = 255 * np.clip((f * t + inside * (1 - t)) / 255, 0, 1) ** gamma
    y = f.mean(2, keepdims=True)
    return np.clip(y + (f - y) * 1.05, 0, 255)[..., ::-1].round().astype(np.uint8)


# ---------- measurements ----------
def measure(alphas, core, faces):
    """Median head and shoulder geometry in px of the given masks. faces: (x, y, w, h) or None per mask."""
    near = cv2.dilate(core.astype(np.uint8), disk(.04 * core.shape[0])) > 0
    out = []
    for al, face in zip(alphas, faces):
        m = cv2.morphologyEx(((al > 127) & near).astype(np.uint8), cv2.MORPH_OPEN, disk(3))
        if not m.any():
            continue
        if face is not None:
            cx, cy, r = face[0] + face[2] / 2, face[1] + face[3] * .35, face[2] / 2
        else:
            # Largest circle that fits in each row, from the top: the head is where the distance to the
            # top reaches 1.35 radii (a head is about 1.35 times as high as wide).
            dist = cv2.distanceTransform(np.pad(m, 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
            rad, top = dist.max(1), int(np.where(m.any(1))[0][0])
            y = np.arange(len(rad))
            hit = np.where((y - top >= 1.35 * rad) & (rad > .02 * core.shape[0]))[0]
            if not len(hit):
                continue
            cy, r = int(hit[0]), rad[hit[0]]
            cx = int(np.argmax(dist[cy]))
        cx, cy = int(np.clip(cx, 0, m.shape[1] - 1)), int(np.clip(cy, 0, m.shape[0] - 1))

        def run_at(y, x):
            row = m[y]
            if not row[x]:
                return None
            gap = np.where(row == 0)[0]
            q = int(np.searchsorted(gap, x))
            return (gap[q - 1] + 1 if q else 0), (gap[q] if q < len(gap) else row.size)
        rows = [run_at(y, cx) for y in range(max(0, int(cy - .3 * r)), min(m.shape[0], int(cy + .3 * r) + 1))]
        rows = np.array([v for v in rows if v], np.float32)
        if not len(rows):
            continue
        left, right = np.median(rows, 0)
        w, mid = right - left, int((left + right) / 2)
        top = np.where(m[:, max(0, int(mid - .3 * w)):int(mid + .3 * w) + 1].any(1))[0][0]
        # Shoulders: below the chin, the first row clearly wider than the head.
        sh = m.shape[0]
        for y in range(min(int(top + 1.05 * w), m.shape[0]), m.shape[0]):
            v = run_at(y, mid)
            if v and v[1] - v[0] > 1.6 * w:
                sh = y
                break
        out.append((top, mid, w, sh))
    if not out:
        ys, xs = np.where(core)
        out = [(ys.min(), np.median(xs), (xs.max() - xs.min()) * .4, ys.min() + (ys.max() - ys.min()) * .45)]
    t, c, w, s = np.median(np.array(out, np.float32), 0)
    return dict(headTop=round(float(t)), headCx=round(float(c)), headW=round(float(w)), shoulderY=round(float(s)))


# ---------- main ----------
def run(video, work, engine="auto", box=None, props="keep", max_side=2560, quality=93, workers=4, limit=None, info=None):
    t0 = time.time()
    video, work = Path(video), Path(work)
    info = info or probe(video)
    sc = min(1, max_side / max(info["width"], info["height"]))
    W, H = (int(round(info[d] * sc / 2)) * 2 for d in ("width", "height"))
    k = min(W, H) / 1080
    if box:
        x, y, w, h = (int(round(v * sc)) for v in box)
        box = (max(0, x), max(0, y), min(w, W - x), min(h, H - y))
        if box[2] < 32 or box[3] < 32:
            sys.exit("--box must lie inside the picture: x,y,w,h in source pixels")
    eng = make_engine(engine, (W, H))
    masks = []
    for i, f in enumerate(frames(video, info, (W, H))):
        if limit and i >= limit:
            break
        masks.append(tuple(pack(m) for m in eng(f)))
        if i % 100 == 99:
            print(f"  masks {i + 1}", flush=True)
    eng.close()
    if not masks:
        sys.exit("No frames decoded")
    n = len(masks)
    print(f"  {n} masks with {eng.name}, {time.time() - t0:.0f}s", flush=True)
    A = analyse(masks, (H, W), box, props)
    cut = A["cut"]

    # one fixed crop box from all frames
    pool = ThreadPoolExecutor(workers)
    seen = np.zeros((H, W), np.uint16)
    base = []
    jobs = deque()

    def one(m):
        a = base_alpha(unpack(m[0]), unpack(m[1]), A, k)
        return pack((a * 255 + .5).astype(np.uint8)), a > .5

    def take():
        b, on = jobs.popleft().result()
        base.append(b)
        np.add(seen, on, out=seen, casting="unsafe")
    for m in masks:
        jobs.append(pool.submit(one, m))
        if len(jobs) > workers * 2:
            take()
    while jobs:
        take()
    del masks
    ys, xs = np.where(seen[:cut] > 0)
    pad = round(24 * k)
    x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - round(.06 * (cut - ys.min()))), cut
    x1 -= (x1 - x0) % 2
    y0 += (y1 - y0) % 2
    # refine with extra rows below the cut, so that the cut itself stays a clean line
    yb = min(H, y1 + round(24 * k))
    sl = (slice(y0, yb), slice(x0, x1))
    hh = y1 - y0
    print(f"  crop x{x0} y{y0} {x1 - x0}x{hh}, {time.time() - t0:.0f}s", flush=True)

    final, out = work / "colour", work / "colour.part"        # swapped in when complete
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)

    plate = None

    def fine(L, b, C=None):
        P = unpack(b)[sl].astype(np.float32) / 255
        if plate is not None:
            P = drop_static_spurs(L, P, plate, k)
        a, fg = refine(L, P, k)
        return L, a, fg, C

    # tone curve and empty background from ~24 spread frames
    pick, samples, ls, als = set(np.linspace(0, n - 1, min(24, n)).astype(int).tolist()), [], [], []
    for i, f in enumerate(frames(video, info, (W, H))):
        if i >= n:
            break
        if i in pick:
            l, a, fg, _ = fine(luma(f[sl]), base[i])
            ls.append(l)
            als.append(a)
            samples.append(fg[:hh][a[:hh] > .95][::7])
    gamma = exposure(samples)
    plate = background(ls, als)
    del ls, als

    local = threading.local()

    def finish(i, prev, cur, nxt):
        if not hasattr(local, "flow"):
            local.flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
        L, a, fg, C = cur.result()
        a = temporal(a, L, [(q.result()[1], q.result()[0]) for q in (prev, nxt) if q], local.flow)
        a = np.where(a < .02, 0, np.where(a > .98, 1, a))[:hh]
        a[components(a > .1, A["core"][y0:y1, x0:x1]) == 0] = 0
        g = colour_grade(C[:hh], a, gamma, k)
        al = (a * 255 + .5).astype(np.uint8)
        g[al == 0] = 0
        Image.fromarray(np.dstack([g, al]), "RGBA").save(out / f"{i:05d}.webp", quality=quality, method=2,
                                                               alpha_quality=100)
        return cv2.resize(al, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) if i % 5 == 0 else None

    # Separate pools: finish() waits for fine() results.
    pool2 = ThreadPoolExecutor(workers)
    ref, done, probes = [None, None], deque(), []

    def collect():
        r = done.popleft().result()
        if r is not None:
            probes.append(r)
    for i, f in enumerate(frames(video, info, (W, H))):
        if i >= n:
            break
        ref.append(pool.submit(fine, luma(f[sl]), base[i], f[sl][..., :3].copy()))
        base[i] = None
        if ref[-2]:
            done.append(pool2.submit(finish, i - 1, ref[-3], ref[-2], ref[-1]))
        ref = ref[-2:]
        if len(done) > workers * 2:
            collect()
        if i % 100 == 99:
            print(f"  cutout {i + 1}/{n}, {time.time() - t0:.0f}s", flush=True)
    done.append(pool2.submit(finish, n - 1, ref[-2], ref[-1], None))
    while done:
        collect()
    core = cv2.resize(A["core"][y0:y1, x0:x1].astype(np.uint8), probes[0].shape[::-1]) > 0
    faces = []
    for i in range(0, n, 5):                               # the face that belongs to the speaker, in probe pixels
        found = eng.faces[i] if i < len(eng.faces) else []
        best = max(found, key=lambda q: q[2] * A["core"][int(np.clip(q[1] + q[3] / 2, 0, H - 1)),
                                                         int(np.clip(q[0] + q[2] / 2, 0, W - 1))], default=None)
        if best is not None and not A["sp"][int(np.clip(best[1] + best[3] / 2, 0, H - 1)),
                                            int(np.clip(best[0] + best[2] / 2, 0, W - 1))] > .5:
            best = None
        faces.append(None if best is None else ((best[0] - x0) / 2, (best[1] - y0) / 2, best[2] / 2, best[3] / 2))
    print(f"  face found in {sum(q is not None for q in faces)} of {len(faces)} sampled frames")
    head = {a: b * 2 for a, b in measure(probes, core, faces).items()}
    subject = dict(fps=info["fps"], count=n, w=int(x1 - x0), h=int(hh), **head, bottom=int(hh),
                   offset=[int(x0), int(y0)], frameW=W, frameH=H)
    old = work / "colour.old"
    shutil.rmtree(old, ignore_errors=True)
    if final.exists():
        final.rename(old)
    out.rename(final)
    shutil.rmtree(old, ignore_errors=True)
    (work / "subject.json").write_text(json.dumps(subject, indent=1))
    print(f"  {n} cutout frames, {time.time() - t0:.0f}s: {json.dumps(subject)}", flush=True)
    return subject


def parse_box(s):
    try:
        b = [int(float(v)) for v in s.split(",")]
        assert len(b) == 4
        return b
    except (ValueError, AssertionError):
        raise argparse.ArgumentTypeError("use x,y,w,h in source pixels")


def add_args(p):
    p.add_argument("--engine", choices=["auto", "vision", "rembg"], default="auto")
    p.add_argument("--box", type=parse_box, help="x,y,w,h in source pixels: only look for the speaker here")
    p.add_argument("--props", choices=["keep", "drop"], default="keep", help="objects in front of the speaker, e.g. a microphone")
    p.add_argument("--workers", type=int, default=4)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("work")
    add_args(p)
    p.add_argument("--limit", type=int, help="only the first N frames (test)")
    a = p.parse_args()
    run(a.video, a.work, a.engine, a.box, a.props, workers=a.workers, limit=a.limit)
