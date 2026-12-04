"""VibeClipper, etapa 4 (edita): inserts que ilustram o que está sendo falado (figurinha de emoji ou cena em tela cheia).

  python scripts/insertos.py --cortes trabalho/cortes.json --n 1 --pedido trabalho/corte-1/insertos-pedido.json \
                             --saida trabalho/corte-1/insertos.json

O pedido (quem escreve é o Claude, lendo o corte) é uma lista, cada item preso a uma palavra do corte:
  {"palavra": "agulha", "tipo": "emoji", "emoji": "💉"}
  {"palavra": "lixão", "tipo": "cena", "busca": "garbage dump", "dur": 2.0}      (foto/vídeo da Pexels; precisa da chave)
  {"palavra": "lixão", "tipo": "cena", "arquivo": "minhas/imagens/lixao.jpg"}   (imagem ou vídeo seu)
  - "palavra": a 1ª vez que ela é dita no corte (ou "ocorrencia": 2 pra 2ª vez); o insert entra no início dela.
  - emoji: figurinha grande que "pula" na tela por ~1,4 s, acima da legenda (Noto Emoji, licença Apache 2.0).
  - cena: tela cheia por ~2 s (zoom lento), a voz continua por baixo e a legenda fica por cima.
    A busca usa a Pexels (fotos e vídeos grátis, uso comercial sem crédito) com a chave PEXELS_API_KEY no .env ou no
    ambiente; sem chave, tenta o Openverse (só domínio público / CC0), que é mais limitado.
O renderizar.py usa o insertos.json (--insertos).
"""
import argparse
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "VibeClipper/1.0"}
NOTO = "https://cdn.jsdelivr.net/gh/googlefonts/noto-emoji@v2.047/png/512/emoji_u{}.png"


def normal(p):
    p = unicodedata.normalize("NFC", p.lower())
    return re.sub(r"[^\w%$]", "", p)


def chave(nome):
    if os.environ.get(nome):
        return os.environ[nome].strip()
    for env in (os.path.join(AQUI, "..", ".env"), os.path.join(os.getcwd(), ".env")):
        if os.path.exists(env):
            for linha in open(env, encoding="utf-8"):
                k, _, v = linha.strip().partition("=")
                if k.strip() == nome and v.strip():
                    return v.strip().strip('"').strip("'")
    return None


def baixar(url, destino, headers=None):
    if os.path.exists(destino) and os.path.getsize(destino) > 0:
        return destino
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    req = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=120) as r, open(destino + ".parcial", "wb") as f:
        f.write(r.read())
    os.replace(destino + ".parcial", destino)
    return destino


def json_de(url, headers=None):
    req = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def emoji_png(emoji, pasta):
    cod = "_".join(f"{ord(c):04x}" for c in emoji if ord(c) != 0xFE0F)
    return baixar(NOTO.format(cod), os.path.join(pasta, f"emoji_{cod}.png"))


def buscar_pexels(busca, pasta, video, k):
    h = {"Authorization": k}
    q = urllib.parse.quote(busca)
    if video:
        d = json_de(f"https://api.pexels.com/videos/search?query={q}&orientation=portrait&size=medium&per_page=5", h)
        for v in d.get("videos", []):
            arqs = sorted([f for f in v["video_files"] if f.get("height") and f["height"] >= 1280 and f["file_type"] == "video/mp4"],
                          key=lambda f: f["height"])
            if arqs:
                return baixar(arqs[0]["link"], os.path.join(pasta, f"pexels_v{v['id']}.mp4")), \
                    f"Pexels (vídeo de {v['user']['name']}): {v['url']}"
    d = json_de(f"https://api.pexels.com/v1/search?query={q}&orientation=portrait&per_page=5", h)
    for p in d.get("photos", []):
        return baixar(p["src"]["large2x"], os.path.join(pasta, f"pexels_{p['id']}.jpg")), \
            f"Pexels (foto de {p['photographer']}): {p['url']}"
    return None, None


def buscar_openverse(busca, pasta):
    q = urllib.parse.quote(busca)
    url = f"https://api.openverse.org/v1/images/?q={q}&license=cc0,pdm&category=photograph&page_size=10"
    for tentativa in range(4):
        try:
            d = json_de(url)
            break
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(30)
    else:
        return None, None
    for r in d.get("results", []):
        if (r.get("width") or 0) >= 900 and r["url"].lower().split("?")[0].endswith((".jpg", ".jpeg", ".png")):
            ext = os.path.splitext(r["url"].split("?")[0])[1]
            try:
                return baixar(r["url"], os.path.join(pasta, f"openverse_{r['id']}{ext}")), \
                    f"Openverse ({r['license'].upper()}): {r.get('foreign_landing_url')}"
            except OSError:
                continue
    return None, None


def achar_palavra(palavras, alvo, ocorrencia=1):
    a = [normal(x) for x in alvo.split()]
    ns = [normal(w["p"]) for w in palavras]
    vistos = 0
    for i in range(len(ns) - len(a) + 1):
        if ns[i:i + len(a)] == a:
            vistos += 1
            if vistos == ocorrencia:
                return palavras[i]["ini"]
    return None


def main():
    sys.path.insert(0, AQUI)
    import comum
    comum.preparar()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cortes", required=True)
    ap.add_argument("--n", type=int, required=True)
    ap.add_argument("--pedido", required=True, help="lista de inserts (json)")
    ap.add_argument("--saida", required=True)
    a = ap.parse_args()
    corte = next(c for c in json.load(open(a.cortes, encoding="utf-8"))["cortes"] if c["n"] == a.n)
    pedido = json.load(open(a.pedido, encoding="utf-8"))
    pasta = os.path.join(os.path.dirname(os.path.abspath(a.saida)), "insertos")
    k_pexels = chave("PEXELS_API_KEY")
    out = []
    for it in pedido:
        t = achar_palavra(corte["palavras"], it["palavra"], it.get("ocorrencia", 1))
        if t is None or t >= corte["dur"] - 0.3:
            print(f"[insertos] não achei '{it['palavra']}' no corte {a.n}: pulei", file=sys.stderr)
            continue
        tipo = it.get("tipo", "emoji")
        dur = float(it.get("dur", 1.4 if tipo == "emoji" else 2.0))
        try:
            if tipo == "emoji":
                arq, origem = emoji_png(it["emoji"], pasta), "Noto Emoji (Apache 2.0)"
            elif it.get("arquivo"):
                arq, origem = os.path.abspath(it["arquivo"]), "arquivo seu"
            elif k_pexels:
                arq, origem = buscar_pexels(it["busca"], pasta, it.get("video", True), k_pexels)
            else:
                arq, origem = buscar_openverse(it["busca"], pasta)
        except OSError as e:
            arq, origem = None, str(e)
        if not arq:
            print(f"[insertos] '{it['palavra']}': não achei imagem ({origem or it.get('busca')}): pulei", file=sys.stderr)
            continue
        out.append({"t": round(max(0.0, t - (0.05 if tipo == "emoji" else 0.1)), 3), "dur": dur, "tipo": tipo,
                    "arquivo": arq, "palavra": it["palavra"], "origem": origem})
    out.sort(key=lambda x: x["t"])
    json.dump({"insertos": out}, open(a.saida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"[insertos] corte {a.n}: " + (", ".join(f"{x['tipo']} '{x['palavra']}'@{x['t']:.1f}" for x in out) or "nenhum"))


if __name__ == "__main__":
    main()
