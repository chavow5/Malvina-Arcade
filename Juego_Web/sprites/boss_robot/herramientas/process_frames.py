import sys, os, json
import numpy as np
from PIL import Image
from collections import deque

OUT_DIR = r'C:\Users\david\Desktop\Heladeria Malvinas\Juego_Web\sprites\boss_robot'
TARGET_H = 640          # tall canvas (character incl. flame/horns)
CANVAS_W, CANVAS_H = 720, 760
FOOT_Y = 730            # shared baseline for feet (grounded poses)
CX = CANVAS_W // 2      # shared horizontal anchor (body center)

def key(path):
    im = Image.open(path).convert('RGB')
    arr = np.array(im, dtype=np.float32)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    max_rb = np.maximum(r, b)
    g_exc = g - max_rb
    h, w = g_exc.shape
    strong = (g_exc > 75) & (g > 110)
    dist = np.full((h, w), 99, dtype=np.int32)
    q = deque()
    ys, xs = np.where(strong)
    dist[ys, xs] = 0
    for y, x in zip(ys.tolist(), xs.tolist()):
        if (y > 0 and not strong[y-1, x]) or (y < h-1 and not strong[y+1, x]) or (x > 0 and not strong[y, x-1]) or (x < w-1 and not strong[y, x+1]):
            q.append((y, x))
    while q:
        y, x = q.popleft()
        d = dist[y, x]
        if d >= 6:
            continue
        for ny, nx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
            if 0 <= ny < h and 0 <= nx < w and dist[ny, nx] > d + 1:
                dist[ny, nx] = d + 1
                q.append((ny, nx))
    alpha = np.ones((h, w), dtype=np.float32)
    alpha[strong] = 0.0
    edge = (dist >= 1) & (dist <= 4) & (g_exc > 8)
    t = np.clip((g_exc - 10.0) / 65.0, 0.0, 1.0)
    alpha[edge] = 1.0 - t[edge]
    halo = (dist >= 1) & (dist <= 2) & (g_exc > 28)
    alpha[halo] = np.minimum(alpha[halo], np.clip((52.0 - g_exc[halo]) / 24.0, 0.0, 1.0))
    out = arr.copy()
    ds = (dist <= 6) & (g_exc > 0)
    out[..., 1][ds] = max_rb[ds]
    semi = (dist >= 1) & (dist <= 3) & (alpha > 0) & (alpha < 0.98) & (max_rb < 60)
    for c in range(3):
        out[..., c][semi] = np.clip(out[..., c][semi] * 0.5, 0, 255)
    rgba = np.dstack([np.clip(out, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    return rgba

def anchor_x(rgba):
    # median x of dark apron pixels in the torso band (stable across poses)
    a = rgba[..., 3] > 200
    ys, xs = np.where(a)
    y0, y1 = ys.min(), ys.max()
    band = (np.arange(rgba.shape[0])[:, None] >= y0 + 0.55*(y1-y0)) & (np.arange(rgba.shape[0])[:, None] <= y0 + 0.72*(y1-y0))
    dark = (rgba[..., :3].max(axis=2) < 70) & a & band
    xx = np.where(dark)[1]
    return float(np.median(xx)) if len(xx) else (xs.min()+xs.max())/2.0

def body_bbox(rgba):
    # bounding box of all visible pixels
    a = rgba[..., 3] > 12
    ys, xs = np.where(a)
    return xs.min(), ys.min(), xs.max(), ys.max()

def main():
    # args: name=path name=path ... ; first one named idle defines scale
    items = [a.split('=', 1) for a in sys.argv[1:]]
    keyed = {n: key(p) for n, p in items}
    boxes = {n: body_bbox(v) for n, v in keyed.items()}
    # one global scale from idle so poses keep identical proportions
    ix0, iy0, ix1, iy1 = boxes['idle']
    scale = TARGET_H / (iy1 - iy0 + 1)
    # shared horizontal anchor: horizontal center of the idle torso area (use bbox center of idle)
    idle_cx = (ix0 + ix1) / 2.0
    idle_foot = iy1
    meta = {}
    for n, rgba in keyed.items():
        x0, y0, x1, y1 = boxes[n]
        im = Image.fromarray(rgba, 'RGBA')
        new_w = max(1, round(im.width * scale))
        new_h = max(1, round(im.height * scale))
        im = im.resize((new_w, new_h), Image.Resampling.LANCZOS)
        # horizontal: align using bbox center to idle center (poses extend differently, keep body anchored)
        cx_n = anchor_x(rgba) * scale
        foot_n = y1 * scale
        # airborne pose keeps its own foot offset relative to idle foot (jump is drawn higher than idle already)
        foot_n_target = FOOT_Y
        ox = round(CX - cx_n)
        oy = round(foot_n_target - foot_n)
        canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
        canvas.alpha_composite(im, (ox, oy)) if (ox >= 0 and oy >= 0) else canvas.paste(im, (ox, oy), im)
        path = os.path.join(OUT_DIR, f'villano_{n}.png')
        canvas.save(path, 'PNG', optimize=True)
        meta[n] = {'file': path, 'bbox': [int(x0), int(y0), int(x1), int(y1)], 'scale': scale}
        print(n, 'saved', canvas.size, 'ox,oy', ox, oy)
    print(json.dumps({'scale': scale}))

if __name__ == '__main__':
    main()

