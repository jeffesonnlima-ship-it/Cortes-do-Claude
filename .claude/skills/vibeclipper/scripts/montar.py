"""VibeClipper: junta o GANCHO (a frase mais forte do corte, uns poucos segundos) na frente do corte.

  python scripts/montar.py ganchos trabalho/escolha.json --saida trabalho/escolha-gancho.json
      -> monta a escolha só dos ganchos (o campo "gancho" de cada corte: linha_ini, linha_fim, pular_ini, cortar_fim),
         pra validar com: escolher.py validar ... --saida trabalho/ganchos.json --min 2 --max 10
  python scripts/montar.py juntar --gancho saida/x/gancho-1.mp4 --corte saida/x/sem-gancho-1.mp4 --saida saida/x/corte-1.mp4
      -> o vídeo final: gancho + corte, com o mesmo formato (1080x1920, 30 fps, H.264 + AAC).
"""
import argparse
import json
import os
import subprocess
import sys


def ganchos(arq_esc, saida):
    esc = json.load(open(arq_esc, encoding="utf-8"))
    out = []
    for c in esc["cortes"]:
        g = c.get("gancho")
        if not g:
            raise SystemExit(f"[montar] o corte '{c['titulo']}' não tem o campo gancho")
        out.append({"titulo": c["titulo"], "nota": c["nota"], "legenda": "", "porque": "gancho",
                    "linha_ini": g["linha_ini"], "linha_fim": g.get("linha_fim", g["linha_ini"]),
                    "pular_ini": g.get("pular_ini", 0), "cortar_fim": g.get("cortar_fim", 0),
                    "enfase": c.get("enfase", []), "correcoes": c.get("correcoes", [])})
    json.dump({"cor_marca": esc.get("cor_marca"), "cortes": out}, open(saida, "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"[montar] {len(out)} ganchos -> {saida}")


def juntar(gancho, corte, saida):
    fc = ("[0:v]setsar=1,fps=30[g];[1:v]setsar=1,fps=30[c];"
          "[0:a]aresample=48000[ga];[1:a]aresample=48000[ca];[g][ga][c][ca]concat=n=2:v=1:a=1[v][a]")
    enc = ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-profile:v", "high"]
    r = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    if "h264_nvenc" in r and __import__("comum").tem_nvenc():
        enc = ["-c:v", "h264_nvenc", "-preset", "p6", "-rc", "vbr", "-cq", "19", "-b:v", "12M"]
    os.makedirs(os.path.dirname(os.path.abspath(saida)), exist_ok=True)
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", gancho, "-i", corte, "-filter_complex", fc,
                    "-map", "[v]", "-map", "[a]", *enc, "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", saida], check=True)
    import comum
    comum.limpar_metadados(saida)
    d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", saida],
                       capture_output=True, text=True).stdout.strip()
    print(f"[montar] {saida}: {float(d):.1f} s")


def main():
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import comum
    comum.preparar()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    g = sub.add_parser("ganchos")
    g.add_argument("escolha")
    g.add_argument("--saida", required=True)
    j = sub.add_parser("juntar")
    j.add_argument("--gancho", required=True)
    j.add_argument("--corte", required=True)
    j.add_argument("--saida", required=True)
    a = ap.parse_args()
    if a.cmd == "ganchos":
        ganchos(a.escolha, a.saida)
    else:
        juntar(a.gancho, a.corte, a.saida)


if __name__ == "__main__":
    main()
