"""VibeClipper, etapa 4 (edita): a montagem do corte, com ritmo de editor (gancho na frente, sem pausa, sem enrolação).

  python scripts/montar.py --cortes trabalho/cortes.json --n 3 --roteiro trabalho/corte-3/roteiro.json \
                           --pasta trabalho/corte-3/editado

O roteiro (quem escreve é o Claude, lendo o corte com as palavras numeradas) diz QUAIS palavras entram e em que ordem:
  {"gancho": [[59, 71]],                       a frase mais forte do corte, nos primeiros segundos (cold open)
   "corpo":  [[18, 27], [28, 31], [33, 38]],   a história, só com o que importa (intervalos de palavras, inclusive)
   "impacto": 173,                             (opcional) a palavra do momento de impacto: P&B + zoom lento + grave
   "max": 45,                                  (opcional) duração máxima; avisa se passar
   "pausa": 0.55, "folga": 0.25,               (opcional) o ritmo: veja --pausa e --folga
   "frases": [...], "destaques": [...]}        (opcional) as frases da legenda e as palavras de destaque (legendar.py)
Os números são os índices das palavras do corte (`--listar` mostra o corte numerado).

O que ele faz:
  - dentro de cada intervalo, corta toda pausa maior que 0,22 s (respiração, "é...", silêncio) e deixa só uma folga curta
    em volta das palavras, pra fala ficar corrida sem soar picotada;
  - junta tudo (gancho + corpo) num vídeo novo, com micro-fade no áudio de cada emenda (sem estalo);
  - grava o cortes.json do corte montado (as palavras com o tempo NOVO, os pontos de emenda e o impacto), que segue
    pelo enquadrar.py, legendar.py, efeitos.py e renderizar.py como qualquer corte.
"""
import argparse
import json
import os
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
PAUSA = 0.22      # pausa maior que isso, dentro de uma fala, é cortada
ANTES, DEPOIS = 0.05, 0.09


def pedacos(palavras, intervalos, dur_fonte, pausa=PAUSA, folga=DEPOIS):
    """Lista de (ini, fim, [índices]) no tempo da fonte: cada intervalo quebrado nas pausas longas."""
    out = []
    for a, b in intervalos:
        bloco = [a]
        for i in range(a + 1, b + 1):
            if palavras[i]["ini"] - palavras[i - 1]["fim"] > pausa:
                out.append(bloco)
                bloco = []
            bloco.append(i)
        out.append(bloco)
    res = []
    for bl in out:
        ini = max(0.0, palavras[bl[0]]["ini"] - max(ANTES, folga * 0.6))
        fim = min(dur_fonte, palavras[bl[-1]]["fim"] + folga)
        if bl[0] > 0:                                          # a folga não pode pegar a palavra de antes
            ini = max(ini, min(palavras[bl[0] - 1]["fim"] + 0.01, palavras[bl[0]]["ini"]))
        if bl[-1] + 1 < len(palavras):
            fim = min(fim, max(palavras[bl[-1] + 1]["ini"] - 0.01, palavras[bl[-1]]["fim"]))
        res.append((round(ini, 3), round(fim, 3), bl))
    return res


def duracao(arq):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", arq],
                       capture_output=True, text=True)
    return float(r.stdout.strip())


def main():
    sys.path.insert(0, AQUI)
    import comum
    comum.preparar()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cortes", required=True)
    ap.add_argument("--n", type=int, required=True)
    ap.add_argument("--roteiro", default=None)
    ap.add_argument("--pasta", default=None, help="pasta do corte montado (fonte.mp4 + cortes.json)")
    ap.add_argument("--fonte", default=None, help="o fonte.mp4 do corte (padrão: <pasta do cortes.json>/corte-N/fonte.mp4)")
    ap.add_argument("--pausa", type=float, default=PAUSA,
                    help=f"corta só silêncio maior que isso, em s (padrão {PAUSA}: bem corrido; 0.5 a 0.6: com respiro)")
    ap.add_argument("--folga", type=float, default=DEPOIS,
                    help=f"respiro deixado depois de cada fala, em s (padrão {DEPOIS}; 0.2 a 0.3 soa natural)")
    ap.add_argument("--listar", action="store_true", help="só mostra as palavras do corte numeradas, com o tempo")
    a = ap.parse_args()
    todos = json.load(open(a.cortes, encoding="utf-8"))
    corte = next(c for c in todos["cortes"] if c["n"] == a.n)
    pal = corte["palavras"]
    if a.listar:
        for i, w in enumerate(pal):
            gap = pal[i + 1]["ini"] - w["fim"] if i + 1 < len(pal) else 0
            print(f"{i}:{w['p']}[{w['ini']:.2f}]" + (f" <{gap:.2f}>" if gap > PAUSA else ""), end="  ")
        print()
        return
    rot = json.load(open(a.roteiro, encoding="utf-8"))
    fonte = a.fonte or os.path.join(os.path.dirname(os.path.abspath(a.cortes)), f"corte-{a.n}", "fonte.mp4")
    dur_fonte = duracao(fonte)
    pa, fo = rot.get("pausa", a.pausa), rot.get("folga", a.folga)
    ps = pedacos(pal, rot.get("gancho", []), dur_fonte, pa, fo) + pedacos(pal, rot["corpo"], dur_fonte, pa, fo)

    # o vídeo montado: trim de cada pedaço + concat (o áudio com micro-fade em cada emenda)
    # cada pedaço é uma entrada própria (-ss antes do -i): nada fica guardado na memória esperando a vez dele
    fc, rot_v, entradas = [], [], []
    for k, (ini, fim, _) in enumerate(ps):
        d = fim - ini
        f = min(0.012, d / 4)
        antes = min(ini, 2.0)                              # busca um pouco antes e corta exato com o trim
        entradas += ["-ss", f"{ini - antes:.3f}", "-t", f"{d + antes + 0.5:.3f}", "-i", fonte]
        fc.append(f"[{k}:v]trim={antes:.3f}:{antes + d:.3f},setpts=PTS-STARTPTS[v{k}]")
        fc.append(f"[{k}:a]atrim={antes:.3f}:{antes + d:.3f},asetpts=PTS-STARTPTS,afade=t=in:d={f:.3f},"
                  f"afade=t=out:st={d - f:.3f}:d={f:.3f}[a{k}]")
        rot_v.append(f"[v{k}][a{k}]")
    fc.append("".join(rot_v) + f"concat=n={len(ps)}:v=1:a=1[v][a]")
    os.makedirs(a.pasta, exist_ok=True)
    saida = os.path.join(a.pasta, "fonte.mp4")
    from cortar import enc_video
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", *entradas, "-filter_complex", ";".join(fc), "-map", "[v]",
                    "-map", "[a]", "-r", "30", *enc_video(alta=True), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k",
                    "-ar", "48000", "-movflags", "+faststart", saida], check=True)

    # as palavras no tempo novo, as emendas e o impacto
    novas, emendas, t, t_impacto = [], [], 0.0, None
    for k, (ini, fim, idx) in enumerate(ps):
        if k > 0:
            emendas.append(round(t, 3))
        for i in idx:
            w = dict(pal[i])
            w["ini"], w["fim"] = round(t + w["ini"] - ini, 3), round(t + min(w["fim"], fim) - ini, 3)
            w["orig"] = i
            novas.append(w)
            if rot.get("impacto") == i and t_impacto is None:
                t_impacto = w["ini"]
        t += fim - ini
    dur = round(duracao(saida), 3)
    n_gancho = len(pedacos(pal, rot.get("gancho", []), dur_fonte, pa, fo))
    novo = {k: v for k, v in corte.items() if k not in ("palavras", "dur", "ini", "fim")}
    novo.update({"n": a.n, "dur": dur, "palavras": novas, "emendas": emendas,
                 "gancho_ate": emendas[n_gancho - 1] if n_gancho and emendas else 0.0, "impacto": t_impacto,
                 **{k: rot[k] for k in ("frases", "destaques") if rot.get(k)},
                 "montado_de": {"ini_original": corte.get("ini"), "dur_original": corte["dur"], "roteiro": rot}})
    out = {k: v for k, v in todos.items() if k != "cortes"}
    out["cortes"] = [novo]
    json.dump(out, open(os.path.join(a.pasta, "cortes.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    aviso = f"  AVISO: passou de {rot['max']} s" if rot.get("max") and dur > rot["max"] else ""
    print(f"[montar] corte {a.n}: {corte['dur']:.1f} s -> {dur:.1f} s, {len(ps)} pedaços ({len(emendas)} emendas), "
          f"gancho até {novo['gancho_ate']:.1f} s" + (f", impacto em {t_impacto:.1f} s" if t_impacto is not None else "") +
          f" -> {saida}{aviso}")


if __name__ == "__main__":
    main()
