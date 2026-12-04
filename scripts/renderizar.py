"""VibeClipper, etapa 4 (edita): renderiza o corte final na vertical, em 1080p (1080x1920, Full HD), 30 fps, H.264 + AAC.

  python scripts/renderizar.py --fonte trabalho/corte-1/fonte.mp4 --plano trabalho/corte-1/plano.json \
        --legenda trabalho/corte-1/legenda.ass --sfx trabalho/corte-1/sfx.json --saida saida/corte-1.mp4
  python scripts/renderizar.py --fonte ... --plano ... --saida saida/corte-1-cru.mp4 --cru     (só cortado e enquadrado)

  - a moldura 9:16 de cada cena e os zooms em volta do rosto vêm do plano.json (enquadrar.py), quadro a quadro, sem tremer;
  - a legenda .ass (legendar.py) é queimada por cima;
  - o áudio original é normalizado (-14 LUFS, o padrão dos Shorts/Reels) e os efeitos (efeitos.py) entram por baixo;
  - --tremor: um tranco curto de câmera em cada palavra de impacto (os "impactos" que o legendar.py grava);
  - --insertos: as figurinhas (emoji) e as cenas em tela cheia que ilustram a fala (insertos.py), com a legenda por cima;
  - --cinema: correção de cor (contraste, pele, sombra fria e luz quente), nitidez e vinheta leve;
  - --impacto T: o momento de impacto em T (flash, preto e branco e zoom lento por ~1,6 s), com a legenda por cima;
  - usa a placa NVIDIA (h264_nvenc) se tiver; senão libx264.
"""
import argparse
import json
import os
import subprocess
import sys
import time

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from enquadrar import moldura  # noqa: E402

LARG, ALT, FPS = 1080, 1920, 30


def enc_video():
    from comum import tem_nvenc
    if tem_nvenc():
        return ["-c:v", "h264_nvenc", "-preset", "p6", "-tune", "hq", "-rc", "vbr", "-cq", "19", "-b:v", "12M",
                "-maxrate", "20M", "-bufsize", "24M", "-profile:v", "high"]
    return ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high"]


def faixa(plano):
    """A faixa vertical que o decodificador já recorta (fixa em cada cena): a moldura 9:16 mais o quanto ela anda na cena."""
    W = plano["W"]
    anda = max(c.get("x_max", c["x0"]) - c.get("x_min", c["x0"]) for c in plano["cenas"])
    bw = min(W, int(round(plano["moldura_w"] + anda)) // 2 * 2 + 4)
    xs = [min(max(int(c.get("x_min", c["x0"])), 0), W - bw) for c in plano["cenas"]]
    return bw, xs


def caminho_filtro(p, base):
    """Caminho pro filtro ass do ffmpeg: relativo à pasta de saída (sem o "C:" que o filtro entende errado); se estiver em
    outro disco, absoluto com o ":" escapado."""
    try:
        r = os.path.relpath(p, base)
    except ValueError:
        r = os.path.abspath(p)
    return r.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def x_por_cena(plano, xs):
    """Expressão do ffmpeg com o x da faixa de cada cena."""
    exp = str(xs[-1])
    for c, x in zip(reversed(plano["cenas"][:-1]), reversed(xs[:-1])):
        exp = f"if(lt(t\\,{c['fim']:.4f})\\,{x}\\,{exp})"
    return exp


def tremor_em(impactos, t, dur=0.28, amp=16.0):
    """Deslocamento (dx, dy) em pixels da saída: um tranco curto que some rápido, logo depois de cada palavra de impacto."""
    for t0 in impactos:
        u = t - t0
        if 0 <= u < dur:
            k = (1 - u / dur) ** 2 * amp
            return k * np.sin(u * 2 * np.pi * 22), k * 0.6 * np.cos(u * 2 * np.pi * 17)
    return 0.0, 0.0


def _cobrir(img, w, h, z=1.0):
    """Redimensiona cobrindo w x h (corta o excesso no centro), com zoom extra z."""
    import cv2
    ih, iw = img.shape[:2]
    s = max(w / iw, h / ih) * z
    r = cv2.resize(img, (int(round(iw * s)) + 1, int(round(ih * s)) + 1), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
    y0, x0 = (r.shape[0] - h) // 2, (r.shape[1] - w) // 2
    return r[y0:y0 + h, x0:x0 + w]


class Insertos:
    """Desenha os inserts (insertos.py) por cima do quadro: cena em tela cheia (foto com zoom lento ou vídeo) ou figurinha."""

    def __init__(self, arq):
        import cv2
        self.cv2 = cv2
        self.itens = json.load(open(arq, encoding="utf-8"))["insertos"] if arq else []
        for it in self.itens:
            it["_video"] = it["arquivo"].lower().endswith((".mp4", ".mov", ".webm", ".m4v"))
            if it["tipo"] == "emoji":
                it["_img"] = cv2.imread(it["arquivo"], cv2.IMREAD_UNCHANGED)
            elif not it["_video"]:
                it["_img"] = cv2.imread(it["arquivo"], cv2.IMREAD_COLOR)
            it["_cap"] = None

    def _quadro_video(self, it, u):
        if it["_cap"] is None:
            it["_cap"] = self.cv2.VideoCapture(it["arquivo"])
            it["_fps"] = it["_cap"].get(self.cv2.CAP_PROP_FPS) or 30
            it["_ult"] = None
        alvo = int(u * it["_fps"])
        while it.get("_lidos", 0) <= alvo:
            ok, q = it["_cap"].read()
            if not ok:
                break
            it["_ult"], it["_lidos"] = q, it.get("_lidos", 0) + 1
        return it["_ult"]

    def aplicar(self, quadro, t):
        for it in self.itens:
            u = t - it["t"]
            if not 0 <= u < it["dur"]:
                continue
            if it["tipo"] == "cena":
                src = self._quadro_video(it, u) if it["_video"] else it["_img"]
                if src is None:
                    continue
                z = 1.0 if it["_video"] else 1.0 + 0.08 * u / it["dur"]          # foto: zoom lento (Ken Burns)
                cena = _cobrir(src, LARG, ALT, z)
                a = min(1.0, u / 0.12, (it["dur"] - u) / 0.12)                   # entra e sai rápido, sem corte seco
                quadro = cena if a >= 1 else self.cv2.addWeighted(cena, a, quadro, 1 - a, 0)
            else:
                img = it["_img"]
                if img is None:
                    continue
                d = it["dur"]
                esc = (0.4 + 0.8 * u / 0.14) if u < 0.14 else (1.2 - 0.2 * min(1, (u - 0.14) / 0.12)) if u < 0.26 else \
                    (1.0 if u < d - 0.18 else max(0.0, (d - u) / 0.18))
                lado = int(round(270 * esc))
                if lado < 8:
                    continue
                e = self.cv2.resize(img, (lado, lado), interpolation=self.cv2.INTER_AREA)
                cx, cy = int(LARG * 0.76), int(ALT * 0.55)               # no ombro, sem cobrir o rosto
                x0, y0 = cx - lado // 2, cy - lado // 2
                x1, y1 = max(0, x0), max(0, y0)
                x2, y2 = min(LARG, x0 + lado), min(ALT, y0 + lado)
                pe = e[y1 - y0:y2 - y0, x1 - x0:x2 - x0]
                if pe.shape[2] == 4:
                    al = (pe[:, :, 3:4].astype(np.float32) / 255)
                    quadro = quadro.copy() if not quadro.flags.writeable else quadro
                    quadro[y1:y2, x1:x2] = (pe[:, :, :3] * al + quadro[y1:y2, x1:x2] * (1 - al)).astype(np.uint8)
        return quadro


CINEMA = ("eq=contrast=1.07:saturation=1.08:gamma=0.98,"
          "colorbalance=rs=-0.03:bs=0.04:rh=0.03:bh=-0.03,"          # sombra levemente fria, luz quente (pele bonita)
          "unsharp=5:5:0.55:5:5:0.0,vignette=angle=PI/5")


def renderizar(fonte, plano, saida, legenda=None, sfx=None, cru=False, ate=None, tremor=False, insertos=None,
               cinema=False, impacto=None, impacto_dur=1.6):
    import cv2
    ins = Insertos(insertos if not cru else None)
    W, H = plano["W"], plano["H"]
    bw, xs = faixa(plano)
    dur = min(plano["dur"], ate) if ate else plano["dur"]
    nq = int(round(dur * FPS))
    dec = ["ffmpeg", "-nostdin", "-v", "error", "-i", fonte, "-t", f"{dur:.3f}", "-vf",
           f"fps={FPS},crop={bw}:{H}:'{x_por_cena(plano, xs)}':0", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    pasta = os.path.dirname(os.path.abspath(saida))
    os.makedirs(pasta, exist_ok=True)
    vf = "null"
    if legenda and not cru:
        meta = os.path.splitext(legenda)[0] + ".json"
        fontsdir = json.load(open(meta, encoding="utf-8"))["pasta_fonte"] if os.path.exists(meta) else None
        vf = f"ass='{caminho_filtro(legenda, pasta)}'" + (f":fontsdir='{caminho_filtro(fontsdir, pasta)}'" if fontsdir else "")
    entradas = ["-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{LARG}x{ALT}", "-r", str(FPS), "-i", "-",
                "-i", os.path.abspath(fonte)]
    impactos = []
    if tremor and legenda and not cru:
        meta_l = os.path.splitext(legenda)[0] + ".json"
        if os.path.exists(meta_l):
            impactos = json.load(open(meta_l, encoding="utf-8")).get("impactos", [])
    sons = []
    if sfx and not cru:
        d = json.load(open(sfx, encoding="utf-8"))
        sons = [s for s in d["sons"] if s["t"] < dur]
        for s in sons:
            entradas += ["-i", os.path.join(d["pasta_sons"], s["som"])]
    voz = "[1:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000"
    if sons:
        fc = [f"{voz}[voz]"]
        for i, s in enumerate(sons):
            ms = int(round(s["t"] * 1000))
            fc.append(f"[{i + 2}:a]aresample=48000,volume={s['ganho_db']}dB,adelay={ms}|{ms}[s{i}]")
        fc.append("[voz]" + "".join(f"[s{i}]" for i in range(len(sons))) +
                  f"amix=inputs={len(sons) + 1}:normalize=0:duration=first,alimiter=limit=0.95[a]")
    else:
        fc = [f"{voz},alimiter=limit=0.95[a]"]
    antes = []
    if cinema and not cru:
        antes.append(CINEMA)
    if impacto is not None and not cru:                    # o momento de impacto: flash curto e preto e branco
        a_, b_ = impacto, impacto + impacto_dur
        antes.append(f"eq=brightness=0.22:enable='between(t,{a_:.3f},{a_ + 0.07:.3f})'")
        antes.append(f"hue=s=0:enable='between(t,{a_:.3f},{b_:.3f})'")
    if antes:
        vf = ",".join(antes) + ("," + vf if vf != "null" else "")
    fc.append(f"[0:v]{vf},format=yuv420p[v]")
    enc = ["ffmpeg", "-nostdin", "-v", "error", "-y", *entradas, "-filter_complex", ";".join(fc), "-map", "[v]",
           "-map", "[a]", "-t", f"{dur:.3f}", *enc_video(), "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
           "-movflags", "+faststart", os.path.basename(saida)]
    pd = subprocess.Popen(dec, stdout=subprocess.PIPE, bufsize=bw * H * 3 * 2)
    pe = subprocess.Popen(enc, stdin=subprocess.PIPE, cwd=pasta)
    tam = bw * H * 3
    t0 = time.time()
    k = 0
    while k < nq:
        b = pd.stdout.read(tam)
        if len(b) < tam:
            break
        q = np.frombuffer(b, np.uint8).reshape(H, bw, 3)
        t = k / FPS
        x, y, w, h, _ = moldura(plano, t, sem_zoom=cru)
        ic = next((i for i, c in enumerate(plano["cenas"]) if c["ini"] <= t < c["fim"]), len(plano["cenas"]) - 1)
        x0 = xs[ic]
        s = LARG / w
        tx, ty = -(x - x0) * s, -y * s
        if impacto is not None and not cru and impacto <= t < impacto + impacto_dur:
            zi = 1.0 + 0.10 * (t - impacto) / impacto_dur        # no impacto, um zoom lento por cima de tudo
            s, tx, ty = s * zi, tx * zi - (zi - 1) * LARG / 2, ty * zi - (zi - 1) * ALT * 0.4
        dx, dy = tremor_em(impactos, t) if impactos else (0.0, 0.0)
        if dx or dy:                                       # no tranco, 3% de zoom no centro pra não aparecer borda
            zt = 1.03
            s, tx, ty = s * zt, tx * zt - (zt - 1) * LARG / 2 + dx, ty * zt - (zt - 1) * ALT / 2 + dy
        m = np.float32([[s, 0, tx], [0, s, ty]])
        out = cv2.warpAffine(q, m, (LARG, ALT), flags=cv2.INTER_LINEAR if s < 1 else cv2.INTER_CUBIC,
                             borderMode=cv2.BORDER_REPLICATE)
        if ins.itens:
            out = ins.aplicar(out, t)
        pe.stdin.write(out.tobytes())
        k += 1
    pe.stdin.close()
    pe.wait()
    pd.stdout.close()
    pd.wait()
    if pe.returncode != 0:
        raise SystemExit(f"[renderizar] o ffmpeg falhou ({saida})")
    print(f"[renderizar] {saida}: {k} quadros ({k / FPS:.1f} s) em {time.time() - t0:.0f} s"
          f"{' (cru)' if cru else ''}, {len(sons)} efeitos" + (f", {len(impactos)} tremores" if impactos else ""))


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import comum
    comum.preparar()                                       # UTF-8 no terminal e o ffmpeg no PATH
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--fonte", required=True)
    ap.add_argument("--plano", required=True)
    ap.add_argument("--saida", required=True)
    ap.add_argument("--legenda", default=None)
    ap.add_argument("--sfx", default=None)
    ap.add_argument("--cru", action="store_true", help="só cortado e enquadrado: sem zoom, sem legenda, sem efeito")
    ap.add_argument("--ate", type=float, default=None)
    ap.add_argument("--tremor", action="store_true", help="tremidinha de câmera nas palavras de impacto (da legenda)")
    ap.add_argument("--cinema", action="store_true", help="cor de cinema: contraste, pele bonita, nitidez e vinheta leve")
    ap.add_argument("--impacto", type=float, default=None,
                    help="segundo do momento de impacto (P&B + flash + zoom lento); com --cortes do montar.py vem sozinho")
    ap.add_argument("--impacto-dur", type=float, default=1.6)
    ap.add_argument("--insertos", default=None, help="insertos.json (insertos.py): figurinhas e cenas que ilustram a fala")
    a = ap.parse_args()
    plano = json.load(open(a.plano, encoding="utf-8"))
    renderizar(a.fonte, plano, a.saida, a.legenda, a.sfx, a.cru, a.ate, a.tremor, a.insertos, a.cinema, a.impacto, a.impacto_dur)


if __name__ == "__main__":
    main()
