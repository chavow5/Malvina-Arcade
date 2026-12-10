import sys, os, json
import numpy as np
from PIL import Image
from collections import deque

OUT_DIR = r'C:\Users\david\Desktop\Heladeria Malvinas\Juego_Web\sprites\boss_robot'
TARGET_H = 640          # altura de referencia del personaje en idle
CANVAS_W, CANVAS_H = 860, 760
FOOT_Y = 730            # línea base compartida para los pies
CX = 460                # ancla horizontal compartida (centro del torso, deja aire extra para la llama a la izquierda)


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
        if (
            (y > 0 and not strong[y - 1, x])
            or (y < h - 1 and not strong[y + 1, x])
            or (x > 0 and not strong[y, x - 1])
            or (x < w - 1 and not strong[y, x + 1])
        ):
            q.append((y, x))
    while q:
        y, x = q.popleft()
        d = dist[y, x]
        if d >= 6:
            continue
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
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
    return np.dstack([np.clip(out, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)


def anchor_x(rgba):
    # Mediana horizontal de los píxeles oscuros del delantal (estable entre poses)
    a = rgba[..., 3] > 200
    ys, xs = np.where(a)
    y0, y1 = ys.min(), ys.max()
    rows = np.arange(rgba.shape[0])[:, None]
    band = (rows >= y0 + 0.55 * (y1 - y0)) & (rows <= y0 + 0.72 * (y1 - y0))
    dark = (rgba[..., :3].max(axis=2) < 70) & a & band
    xx = np.where(dark)[1]
    return float(np.median(xx)) if len(xx) else (xs.min() + xs.max()) / 2.0


def body_bbox(rgba):
    a = rgba[..., 3] > 12
    ys, xs = np.where(a)
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def main():
    # Uso: python process_frames.py idle=<ruta> attack@1.22=<ruta> ...
    # Opcionalmente agregar @factor al nombre para igualar el tamaño del casco respecto a idle.
    entries = []
    for arg in sys.argv[1:]:
        spec, path = arg.split('=', 1)
        if '@' in spec:
            name, mult_s = spec.split('@', 1)
            mult = float(mult_s)
        else:
            name, mult = spec, 1.0
        entries.append((name, mult, path))

    keyed = {n: key(p) for n, _, p in entries}
    boxes = {n: body_bbox(v) for n, v in keyed.items()}
    _, iy0, _, iy1 = boxes['idle']
    base_scale = TARGET_H / (iy1 - iy0 + 1)

    for n, mult, _ in entries:
        rgba = keyed[n]
        x0, y0, x1, y1 = boxes[n]
        scale = base_scale * mult
        im = Image.fromarray(rgba, 'RGBA')
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
        cx_n = anchor_x(rgba) * scale
        foot_n = y1 * scale
        ox = round(CX - cx_n)
        oy = round(FOOT_Y - foot_n)
        left_px = round(ox + x0 * scale)
        right_px = round(ox + x1 * scale)
        top_px = round(oy + y0 * scale)
        clipped = left_px < 0 or top_px < 0 or right_px >= CANVAS_W
        canvas = Image.new('RGBA', (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
        canvas.paste(im, (ox, oy), im)
        out_path = os.path.join(OUT_DIR, f'villano_{n}.png')
        canvas.save(out_path, 'PNG', optimize=True)
        flag = ' [CLIPPED!]' if clipped else ''
        print(f'{n:8s} mult={mult:.2f} span_x=({left_px}..{right_px}) top={top_px} foot={FOOT_Y}{flag}')

    print(json.dumps({'canvas': [CANVAS_W, CANVAS_H], 'anchor': [CX, FOOT_Y], 'base_scale': round(base_scale, 4)}))


if __name__ == '__main__':
    main()
