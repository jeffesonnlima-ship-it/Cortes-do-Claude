"""VibeClipper, etapa 4 (edita): a legenda do corte (arquivo .ass que o renderizar.py queima no vídeo).

  python scripts/legendar.py --cortes trabalho/cortes.json --n 1 --plano trabalho/corte-1/plano.json \
                             --saida trabalho/corte-1/legenda.ass [--cor "#1E6BFF"] [--fonte trabalho]

  - Só 2 ou 3 palavras na tela por vez (fácil de acompanhar, melhora a retenção), em CAIXA ALTA, fonte forte, branca com
    contorno preto, no terço de baixo e sempre ABAIXO do rosto.
  - Cada grupo aparece e some no tempo exato das palavras (o timestamp do Whisper).
  - As palavras de ênfase (as que o Claude marcou no escolha.json, e os números) ganham a cor de destaque.
  - A cor: 1) a que você pedir (--cor); 2) a cor da marca do criador (cor_marca no escolha.json); 3) se não tiver nenhuma,
    ele puxa do próprio vídeo uma cor forte que combina com a identidade dele (função cor_do_video) e anota de onde tirou.
    Por padrão olha os trechos de todos os cortes (trabalho/corte-*/fonte.mp4), espalhados pelo vídeo; --fonte troca isso
    por outro vídeo, pasta ou padrão (ex.: o vídeo inteiro, se você já tem ele no computador). A cor sai uma vez só e fica
    gravada no cortes.json: a mesma em todos os cortes.
  - --estilo duas-fontes: a frase numa fonte limpa (Montserrat ExtraBold), branca, sem contorno (só sombra macia), e UMA
    palavra de destaque por frase em outra fonte (Playfair Display ExtraBold Italic), maior e na cor. Quem escolhe o
    destaque é o Claude ("destaques": [palavras] no corte do cortes.json); sem isso: número > ênfase > palavra mais longa.
    O Claude também pode dividir as frases ("frases": ["eu com 16 anos", "tendo que ir no posto", ...], na ordem e com
    exatamente as palavras do corte); sem isso, a divisão é automática.
  - --estilo karaoke: 3 a 4 palavras na tela e a palavra que está sendo falada acende na cor (e cresce um pouco).
  - --titulo: o título do corte grande, numa tarja da cor, nos primeiros 2 s. --marca "@seucanal": marca d'água em texto.
  - A fonte da legenda é copiada pra pasta do corte (fontes/), assim o render acha ela em qualquer disco.
"""
import argparse
import colorsys
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata

import numpy as np

FIM_FRASE = re.compile(r"[.!?…]['\")»]*$")
LARG, ALT = 1080, 1920

FONTES = ["Montserrat-Black.ttf", "Montserrat-ExtraBold.ttf", "Poppins-Black.ttf", "Poppins-ExtraBold.ttf",
          "ariblk.ttf", "Arial Black.ttf", "impact.ttf", "Impact.ttf", "arialbd.ttf", "Arial Bold.ttf"]


def pastas_de_fonte():
    h = os.path.expanduser("~")
    return [os.path.join(h, ".cache", "vibeclipper", "fontes"),                 # a Montserrat que o instalar.py baixa
            os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts"),
            os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Fonts"),
            "/Library/Fonts", os.path.join(h, "Library", "Fonts"), "/System/Library/Fonts/Supplemental",
            "/usr/share/fonts/truetype", os.path.join(h, ".local", "share", "fonts"), os.path.join(h, ".fonts")]


def nome_familia(caminho):
    """Nome da família como o libass procura (name ID 1 da tabela 'name', ex.: 'Montserrat Black')."""
    import struct
    d = open(caminho, "rb").read()
    try:
        for i in range(struct.unpack(">H", d[4:6])[0]):
            tag, _, off, _ = struct.unpack(">4sIII", d[12 + 16 * i:28 + 16 * i])
            if tag == b"name":
                _, cnt, so = struct.unpack(">HHH", d[off:off + 6])
                for j in range(cnt):
                    pid, _, _, nid, ln, o = struct.unpack(">HHHHHH", d[off + 6 + 12 * j:off + 18 + 12 * j])
                    if pid == 3 and nid == 1:
                        return d[off + so + o:off + so + o + ln].decode("utf-16-be")
    except struct.error:
        pass
    from PIL import ImageFont
    return ImageFont.truetype(caminho, 10).getname()[0]


def achar_fonte(pedida=None):
    """Caminho e nome da família de uma fonte forte instalada (Montserrat Black de preferência)."""
    nomes = ([pedida] if pedida else []) + FONTES
    for nome in nomes:
        if nome and os.path.isfile(nome):
            return nome, nome_familia(nome)
        for d in pastas_de_fonte():
            for raiz, _, arqs in os.walk(d) if os.path.isdir(d) else []:
                if nome in arqs:
                    p = os.path.join(raiz, nome)
                    return p, nome_familia(p)
    raise SystemExit("[legendar] nenhuma fonte forte encontrada; instale a Montserrat (grátis) ou passe --fonte-arquivo")


def normal(p):
    p = unicodedata.normalize("NFC", p.lower())
    return re.sub(r"[^\w%$]", "", p)


def hex_ass(hexcor, alfa=0):
    hexcor = hexcor.lstrip("#")
    r, g, b = int(hexcor[0:2], 16), int(hexcor[2:4], 16), int(hexcor[4:6], 16)
    return f"&H{alfa:02X}{b:02X}{g:02X}{r:02X}"


def videos_de(itens):
    """Os vídeos de onde tirar a cor: arquivo, padrão (corte-*/fonte.mp4) ou pasta de trabalho (pega os corte-*/fonte.mp4)."""
    out = []
    for it in itens:
        if os.path.isdir(it):
            out += sorted(glob.glob(os.path.join(it, "corte-*", "fonte.mp4"))) or sorted(glob.glob(os.path.join(it, "*.mp4")))
        elif any(ch in it for ch in "*?["):
            out += sorted(glob.glob(it))
        elif os.path.exists(it):
            out.append(it)
    return list(dict.fromkeys(out))


def duracao(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arq],
                       capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def cor_do_video(arqs, n=24):
    """Uma cor forte da identidade do vídeo: matiz mais presente entre os pixels saturados e claros (luz do cenário, marca,
    objetos), em quadros espalhados pelo vídeo (ou pelos trechos dos cortes). Devolve o hex já ajustado pra legenda (viva e
    clara) e de onde veio."""
    if isinstance(arqs, str):
        arqs = [arqs]
    fontes = [(a, duracao(a)) for a in arqs]
    fontes = [(a, d) for a, d in fontes if d > 0]
    if not fontes:
        return "#FFD400", "não achei vídeo pra olhar: amarelo padrão"
    por_video = -(-n // len(fontes))
    quadros = [(a, d * (j + 0.5) / por_video) for a, d in fontes for j in range(por_video)]
    hs, pix = [], []
    for arq, t in quadros:
        b = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{t:.2f}", "-i", arq, "-frames:v", "1", "-vf",
                            "scale=320:-2", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        if not b:
            continue
        q = np.frombuffer(b, np.uint8).reshape(-1, 3).astype(np.float32) / 255
        mx, mn = q.max(1), q.min(1)
        s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
        sel = q[(s > 0.65) & (mx > 0.5)]          # só cor forte de verdade (luz, marca), fora a pele
        for r, g, bb in sel[:: max(1, len(sel) // 400)]:
            h, _, _ = colorsys.rgb_to_hsv(r, g, bb)
            hs.append(h); pix.append((r, g, bb))
    if not hs:
        return "#FFD400", "o vídeo não tem cor forte: amarelo padrão"
    hist, bordas = np.histogram(hs, bins=24, range=(0, 1))
    k = int(np.argmax(hist))
    sel = [p for h, p in zip(hs, pix) if bordas[k] <= h < bordas[k + 1]]
    r, g, b = np.median(np.array(sel), axis=0)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    bruto = "#%02X%02X%02X" % tuple(int(round(c * 255)) for c in (r, g, b))
    r2, g2, b2 = colorsys.hsv_to_rgb(h, max(s, 0.78), max(v, 0.98))     # viva e clara pra ler sobre o vídeo
    final = "#%02X%02X%02X" % tuple(int(round(c * 255)) for c in (r2, g2, b2))
    return final, (f"matiz mais presente nos pixels saturados de {len(quadros)} quadros do vídeo ({hist[k] / max(1, sum(hist)):.0%} "
                   f"deles, cor média {bruto}, matiz {h * 360:.0f} graus), clareada pra legenda")


def arrumar_frases(gs, max_pal=4, max_chars=20):
    """Deixa cada grupo com cara de frase: nunca termina em palavra de ligação ("que", "no", "de", "uma"...) e nunca
    separa um número da palavra seguinte ("16 anos"); a palavra que sobra passa pro começo do grupo seguinte."""
    gs = [list(g) for g in gs]
    for i in range(len(gs) - 1):
        g, h = gs[i], gs[i + 1]
        if FIM_FRASE.search(g[-1]["p"]) or (h and h[0]["ini"] - g[-1]["fim"] > 0.4):
            continue
        while len(g) > 1 and (normal(g[-1]["p"]) in VAZIAS or re.fullmatch(r"\d+", normal(g[-1]["p"]))) and \
                len(h) < max_pal and len(" ".join(x["p"] for x in [g[-1]] + h)) <= max_chars:
            h.insert(0, g.pop())
    return [g for g in gs if g]


def grupos_de(palavras, max_pal=3, max_chars=17, pausa=0.32, quebras=()):
    gs, at = [], []
    for i, w in enumerate(palavras):
        at.append(w)
        prox = palavras[i + 1] if i + 1 < len(palavras) else None
        txt = " ".join(x["p"] for x in at)
        fecha = (prox is None or len(at) >= max_pal or FIM_FRASE.search(w["p"]) or
                 (w["p"].endswith(",") and len(at) >= 2) or (prox["ini"] - w["fim"]) > pausa or
                 (len(at) >= 2 and len(txt + " " + prox["p"]) > max_chars) or
                 any(w["ini"] < q <= prox["ini"] for q in quebras))
        if fecha:
            gs.append(at)
            at = []
    # junta palavra sozinha curta com o vizinho quando não tem pausa no meio
    out = []
    for g in gs:
        if out and len(g) == 1 and len(out[-1]) < max_pal and \
                not any(out[-1][-1]["ini"] < q <= g[0]["ini"] for q in quebras) and g[0]["ini"] - out[-1][-1]["fim"] < 0.15 and \
                not FIM_FRASE.search(out[-1][-1]["p"]) and len(" ".join(x["p"] for x in out[-1] + g)) <= max_chars + 3:
            out[-1] = out[-1] + g
        else:
            out.append(g)
    return out


VAZIAS = set("""a o as os um uma uns umas de da do das dos em na no nas nos por pra pro para com sem que e é ou mas se
eu tu ele ela nós vocês eles elas me te se lhe meu minha teu tua seu sua isso isto aquilo esse essa este esta aquele aquela
aí ali lá cá então assim tipo né cara pô porque quando como onde já não sim muito mais menos bem tá vai foi ser ter tem
tinha era sou está estava vou""".split())


JUNTA = re.compile(r" (?=\.\d|%|\$|-\w)")      # o Whisper quebra valores em pedaços: junta na legenda


def destaque_do_grupo(g):
    """A ÚNICA palavra do grupo que ganha a outra fonte: a de ênfase (a mais longa), senão a palavra de conteúdo mais longa."""
    if "_fixo" in g[0]:                                    # escolhida pelo Claude pra esta frase ("" = frase sem destaque)
        return next((w for w in g if g[0]["_fixo"] and normal(w["p"]) == g[0]["_fixo"]), None)
    cand = ([w for w in g if w.get("_pref")] or [w for w in g if re.search(r"\d", w["p"])] or [w for w in g if w["_enf"]] or
            [w for w in g if normal(w["p"]) not in VAZIAS and len(normal(w["p"])) >= 4])
    return max(cand, key=lambda w: len(normal(w["p"]))) if cand else None


def marcar_enfase(palavras, enfase):
    alvos = [[normal(x) for x in e.split()] for e in enfase]
    ns = [normal(w["p"]) for w in palavras]
    marca = [False] * len(palavras)
    for a in alvos:
        if not a:
            continue
        for i in range(len(ns) - len(a) + 1):
            if ns[i:i + len(a)] == a:
                for j in range(i, i + len(a)):
                    marca[j] = True
    for i, w in enumerate(palavras):                                       # números sempre em destaque
        if re.search(r"\d", w["p"]):
            marca[i] = True
    return marca


def limpar(p):
    return re.sub(r"[,;:.…]+$", "", p).upper().replace("{", "(").replace("}", ")")


def tempo_ass(s):
    s = max(0.0, s)
    cs = int(round(s * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def legenda(corte, plano, cor, fonte_arq, fonte_nome, tam=100, y_base=0.68, estilo="padrao", titulo=False, marca_dagua=None,
            fonte_destaque=None, contorno=0):
    from PIL import ImageFont
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from enquadrar import moldura
    pal = corte["palavras"]
    fim_total = corte["dur"]
    pal = [w for w in pal if w["ini"] < fim_total]
    marca = marcar_enfase(pal, corte.get("enfase", []))
    for w, m in zip(pal, marca):
        w["_enf"] = m
    karaoke = estilo == "karaoke"
    duas = estilo == "duas-fontes"
    quebras = [q for q in [corte.get("gancho_ate")] if q]
    if duas:
        tam = 82
        prefs = {normal(x) for x in corte.get("destaques", [])}       # o destaque de cada frase, escolhido pelo Claude
        for w in pal:
            w["_pref"] = normal(w["p"]) in prefs
        gs = None
        if corte.get("frases"):                            # as frases da legenda, divididas pelo Claude
            gs, k = [], 0
            for f in corte["frases"]:
                n = len(f.split())
                gs.append(pal[k:k + n])
                k += n
            if k != len(pal) or any(normal(a) != normal(w["p"]) for f, g in zip(corte["frases"], gs)
                                    for a, w in zip(f.split(), g)):
                print("[legendar] as 'frases' não batem com as palavras do corte: usando a divisão automática",
                      file=sys.stderr)
                gs = None
            ds = corte.get("destaques", [])
            if gs and len(ds) == len(gs):                  # um destaque por frase, na ordem (posicional)
                for g, d in zip(gs, ds):
                    g[0]["_fixo"] = normal(d) if d else ""
        if gs is None:
            gs = arrumar_frases(grupos_de(pal, max_pal=3, max_chars=18, pausa=0.4, quebras=quebras))
        if fonte_destaque:
            d_arq, d_nome = fonte_destaque
            fnt_d = ImageFont.truetype(d_arq, int(tam * 1.38))
        else:
            d_nome, fnt_d = None, None
    elif karaoke:
        tam = 96
        gs = grupos_de(pal, max_pal=4, max_chars=16, pausa=0.4, quebras=[q for q in [corte.get("gancho_ate")] if q])     # até 4 palavras curtas, sempre em letra grande
    else:
        gs = grupos_de(pal, quebras=[q for q in [corte.get("gancho_ate")] if q])
    fnt = ImageFont.truetype(fonte_arq, tam)
    linhas = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {LARG}", f"PlayResY: {ALT}", "WrapStyle: 2",
              "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
              "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
              "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, "
              "MarginR, MarginV, Encoding",
              f"Style: Corte,{fonte_nome},{tam},&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,1,0,1,7,3,5,"
              "40,40,0,1",
              f"Style: Leve,{fonte_nome},{tam},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,"
              "40,40,0,1",
              f"Style: Titulo,{fonte_nome},84,&H00FFFFFF,&H00FFFFFF,{hex_ass(cor)},&H00000000,0,0,0,0,100,100,1,0,3,22,0,5,"
              "60,60,0,1",
              f"Style: Marca,{fonte_nome},46,&H70FFFFFF,&H70FFFFFF,&HA0000000,&HC0000000,0,0,0,0,100,100,2,0,1,3,0,5,"
              "40,40,0,1", "", "[Events]",
              "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    eventos = []
    cor_ass = hex_ass(cor)
    for i, g in enumerate(gs):
        ini = g[0]["ini"]
        prox = gs[i + 1][0]["ini"] if i + 1 < len(gs) else None
        fim = prox if (prox is not None and prox - g[-1]["fim"] < 0.45) else g[-1]["fim"] + 0.18
        fim = min(fim, fim_total)
        if fim - ini < 0.12:
            fim = ini + 0.12
        texto = JUNTA.sub("", " ".join(limpar(w["p"]) for w in g))
        dest = destaque_do_grupo(g) if duas else None
        if duas:
            larg = sum((fnt_d if (x is dest and fnt_d) else fnt).getlength(limpar(x["p"])) for x in g) + fnt.getlength(" ") * (len(g) - 1)
            larg *= 1.04
        else:
            larg = fnt.getlength(texto) + 14 * len(g)
        fs = tam if larg <= 960 else int(tam * 960 / larg)
        # posição: terço de baixo, e sempre abaixo do queixo
        y = y_base * ALT
        for tt in (ini, (ini + fim) / 2, fim - 0.01):
            x0, y0, w0, h0, _ = moldura(plano, tt)
            cena = next((c for c in plano["cenas"] if c["ini"] <= tt < c["fim"]), plano["cenas"][-1])
            fy, fh = cena["face"][1], cena["face"][3]
            queixo = ((fy + fh * 1.12) * plano["H"] - y0) / h0 * ALT
            y = max(y, queixo + fs * 0.75 + 24)
        y = min(y, ALT * 0.80)
        if duas:
            # a frase numa fonte só, branca, SEM contorno (só uma sombra macia por baixo, pra ler sobre qualquer fundo);
            # uma única palavra em destaque na outra fonte (serifada itálica), maior e na cor
            k_d = fs / tam
            fs_d = int(round(tam * 1.38 * k_d))
            partes = []
            for x in g:
                t = limpar(x["p"])
                if x is dest:
                    fn = ("\\fn" + d_nome + "\\i1") if d_nome else ""
                    partes.append("\\h{" + fn + "\\fs%d\\c%s&\\fscx70\\fscy70\\t(0,140,\\fscx100\\fscy100)}" % (fs_d, cor_ass) + t +
                                  "{\\fn" + fonte_nome + "\\i0\\fs%d\\c&H00FFFFFF&\\fscx100\\fscy100}\\h" % fs)
                else:
                    partes.append(t)
            txt = JUNTA.sub("", " ".join(partes))       # "R $1 .000" -> "R$1.000", "1 %" -> "1%"
            base = "\\an5\\pos(%d,%d)\\fs%d" % (LARG // 2, int(y), fs)
            sombra = "{%s\\blur9\\1a&H50&\\c&H000000&\\pos(%d,%d)}" % (base, LARG // 2, int(y) + 6)
            txt_sombra = re.sub(r"\\c&H[0-9A-F]{8}&|\\c&H[0-9A-F]{6}&", "", txt)
            linhas.append(f"Dialogue: 0,{tempo_ass(ini)},{tempo_ass(fim)},Leve,,0,0,0,,{sombra}{txt_sombra}")
            borda = ("\\bord%s\\3c&H000000&" % contorno) if contorno else ""       # --contorno: borda preta fina
            anim = "{%s%s\\fad(60,0)\\fscx92\\fscy92\\t(0,110,\\fscx100\\fscy100)}" % (base, borda)
            linhas.append(f"Dialogue: 1,{tempo_ass(ini)},{tempo_ass(fim)},Leve,,0,0,0,,{anim}{txt}")
        elif karaoke:
            for k, w in enumerate(g):
                a_k = ini if k == 0 else w["ini"]
                b_k = g[k + 1]["ini"] if k + 1 < len(g) else fim
                if b_k - a_k < 0.04:
                    continue
                partes = [("{\\c" + cor_ass + "&\\fscx112\\fscy112}" + limpar(x["p"]) + "{\\c&H00FFFFFF&\\fscx100\\fscy100}")
                          if j == k else limpar(x["p"]) for j, x in enumerate(g)]
                pop = "\\fscx86\\fscy86\\t(0,90,\\fscx100\\fscy100)" if k == 0 else ""
                anim = "{\\an5\\pos(%d,%d)\\fs%d%s}" % (LARG // 2, int(y), fs, pop)
                linhas.append(f"Dialogue: 0,{tempo_ass(a_k)},{tempo_ass(b_k)},Corte,,0,0,0,,{anim}{' '.join(partes)}")
        else:
            partes = []
            for w in g:
                t = limpar(w["p"])
                partes.append("{\\c" + cor_ass + "&}" + t + "{\\c&H00FFFFFF&}" if w["_enf"] else t)
            anim = "{\\an5\\pos(%d,%d)\\fs%d\\fscx86\\fscy86\\t(0,90,\\fscx100\\fscy100)}" % (LARG // 2, int(y), fs)
            linhas.append(f"Dialogue: 0,{tempo_ass(ini)},{tempo_ass(fim)},Corte,,0,0,0,,{anim}{' '.join(partes)}")
        eventos.append({"ini": round(ini, 3), "fim": round(fim, 3), "texto": texto, "y": int(y), "fs": fs,
                        "destaque": limpar(dest["p"]) if dest else None,
                        "enfase": [limpar(w["p"]) for w in g if w["_enf"]],
                        "enfase_t": [round(w["ini"], 3) for w in g if w["_enf"]]})
    if titulo and corte.get("titulo"):                     # o título grande nos primeiros 2,3 s, numa tarja da cor
        t_txt = limpar(corte["titulo"])
        palavras_t = t_txt.split()
        meio = (len(palavras_t) + 1) // 2
        t_txt = " ".join(palavras_t[:meio]) + ("\\N" + " ".join(palavras_t[meio:]) if len(palavras_t) > 3 else "")
        linhas.append("Dialogue: 2,%s,%s,Titulo,,0,0,0,,{\\an5\\pos(%d,%d)\\fscx70\\fscy70\\t(0,120,\\fscx100\\fscy100)"
                      "\\fad(0,250)}%s" % (tempo_ass(0), tempo_ass(min(2.3, fim_total)), LARG // 2, int(ALT * 0.27), t_txt))
    if marca_dagua:                                        # a marca d'água: o @ semitransparente o corte inteiro
        linhas.append("Dialogue: 1,%s,%s,Marca,,0,0,0,,{\\an5\\pos(%d,%d)}%s" % (
            tempo_ass(0), tempo_ass(fim_total), LARG // 2, int(ALT * 0.145), marca_dagua.replace("{", "(").replace("}", ")")))
    return "\n".join(linhas) + "\n", eventos


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import comum
    comum.preparar()                                       # UTF-8 no terminal e o ffmpeg no PATH
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cortes", required=True)
    ap.add_argument("--n", type=int, required=True)
    ap.add_argument("--plano", required=True)
    ap.add_argument("--fonte", nargs="*", default=None,
                    help="de onde tirar a cor, se precisar: vídeo(s), padrão ou pasta (padrão: os trechos de todos os cortes)")
    ap.add_argument("--saida", required=True)
    ap.add_argument("--cor", default=None, help="cor de destaque pedida, ex.: #1E6BFF")
    ap.add_argument("--fonte-arquivo", default=None, help="arquivo .ttf/.otf da fonte da legenda")
    ap.add_argument("--estilo", choices=["padrao", "karaoke", "duas-fontes"], default="padrao",
                    help="padrao: 2 a 3 palavras, ênfase colorida; karaoke: 3 a 4 palavras, a palavra falada acende na cor; "
                         "duas-fontes: frase limpa sem contorno e UMA palavra de destaque em serifada itálica, maior e na cor")
    ap.add_argument("--contorno", type=float, default=0,
                    help="duas-fontes: espessura do contorno preto da legenda em px (padrão 0 = sem contorno; 4 a 6 fica bom)")
    ap.add_argument("--titulo", action="store_true", help="título do corte grande nos primeiros 2 s")
    ap.add_argument("--marca", default=None, help='marca d\'água em texto o corte inteiro, ex.: "@seucanal"')
    a = ap.parse_args()
    todos = json.load(open(a.cortes, encoding="utf-8"))
    corte = next(c for c in todos["cortes"] if c["n"] == a.n)
    plano = json.load(open(a.plano, encoding="utf-8"))
    if a.cor:
        cor, origem = a.cor, "pedida no prompt"
    elif todos.get("cor_marca"):
        cor, origem = todos["cor_marca"], "cor da marca do criador"
    elif todos.get("cor_video"):                                           # já tirada do vídeo: a mesma pra todos os cortes
        cor, origem = todos["cor_video"]["cor"], todos["cor_video"]["origem"]
    else:
        pasta_corte = os.path.dirname(os.path.abspath(a.saida))
        videos = videos_de(a.fonte or [os.path.dirname(pasta_corte)]) or videos_de([pasta_corte])
        cor, origem = cor_do_video(videos, n=48)
        todos["cor_video"] = {"cor": cor, "origem": origem, "videos": [os.path.basename(os.path.dirname(v)) + "/" +
                                                                       os.path.basename(v) for v in videos]}
        json.dump(todos, open(a.cortes, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    destaque = None
    if a.estilo == "duas-fontes":
        farq, fnome = achar_fonte(a.fonte_arquivo or "Montserrat-ExtraBold.ttf")
        try:
            destaque = achar_fonte("PlayfairDisplay-ExtraBoldItalic.ttf")
        except SystemExit:
            print("[legendar] sem a Playfair Display: o destaque sai só na cor (rode o instalar.py)", file=sys.stderr)
    else:
        farq, fnome = achar_fonte(a.fonte_arquivo)
    pasta_fontes = os.path.join(os.path.dirname(os.path.abspath(a.saida)), "fontes")   # a fonte vai junto do corte
    os.makedirs(pasta_fontes, exist_ok=True)
    copia = os.path.join(pasta_fontes, os.path.basename(farq))
    if os.path.abspath(farq) != os.path.abspath(copia):
        shutil.copyfile(farq, copia)
    if destaque:
        copia_d = os.path.join(pasta_fontes, os.path.basename(destaque[0]))
        if os.path.abspath(destaque[0]) != os.path.abspath(copia_d):
            shutil.copyfile(destaque[0], copia_d)
        destaque = (copia_d, destaque[1])
    ass, ev = legenda(corte, plano, cor, copia, fnome, estilo=a.estilo, titulo=a.titulo, marca_dagua=a.marca,
                      fonte_destaque=destaque, contorno=a.contorno)
    open(a.saida, "w", encoding="utf-8").write(ass)
    impactos = []                                          # onde a imagem pode tremer (renderizar.py --tremor)
    for t in sorted(t for g in ev for t in g["enfase_t"]):
        if not impactos or t - impactos[-1] >= 2.0:
            impactos.append(t)
    meta = {"cor": cor, "origem_cor": origem, "fonte": os.path.basename(farq), "fonte_nome": fnome,
            "pasta_fonte": pasta_fontes, "estilo": a.estilo, "grupos": ev, "impactos": impactos}
    json.dump(meta, open(os.path.splitext(a.saida)[0] + ".json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"[legendar] corte {a.n}: {len(ev)} legendas, cor {cor} ({origem}), fonte {fnome}")


if __name__ == "__main__":
    main()
