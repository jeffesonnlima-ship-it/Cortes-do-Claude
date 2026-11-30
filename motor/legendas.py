# Gera legendas (1-3 palavras) a partir dos tempos por palavra do Whisper, com correções de grafia.
# uso: python3 legendas.py projetos/barbados/words.json web/captions.json
import json, sys
W = json.load(open(sys.argv[1]))
fix = {'balisas.': 'balizas!', '1994,': '1994,', 'vencer.': 'vencer!', 'verdade.': 'verdade!', 'maluca.': 'maluca!',
       'prorrogação.': 'prorrogação!', 'loucura.': 'loucura!', 'gols.': 'gols!', 'classificação.': 'classificação!',
       'futebol.': 'futebol…', 'chuteiras.': 'chuteiras!', 'Marcou': 'marcou'}
# junta "fute"+"suando" -> Futzuando ; "4" "-2" -> "4 a 2"
out = []; i = 0
while i < len(W):
    s, e, w = W[i]
    if w == 'fute' and i + 1 < len(W): out.append([s, W[i + 1][1], 'Futzuando']); i += 2; continue
    if w == '4' and i + 1 < len(W) and W[i + 1][2] == '-2': out.append([s, W[i][1], '4']); out.append([W[i + 1][0], W[i + 1][0] + 0.15, 'a']); out.append([W[i + 1][0] + 0.15, W[i + 1][1], '2']); i += 2; continue
    out.append([s, e, fix.get(w, w)]); i += 1
out[0][2] = 'Imagina'
chunks = []; cur = []
for k, (s, e, w) in enumerate(out):
    if cur and (len(cur) >= 3 or cur[-1][2][-1] in ',.!?…' or s - cur[-1][1] > 0.35 or len(' '.join(x[2] for x in cur + [[0, 0, w]])) > 16):
        chunks.append(cur); cur = []
    cur.append([s, e, w])
chunks.append(cur)
res = []
for j, c in enumerate(chunks):
    st = c[0][0]; en = chunks[j + 1][0][0] if j + 1 < len(chunks) else c[-1][1] + 0.6
    en = min(en, c[-1][1] + 0.6)
    res.append({'s': round(st, 2), 'e': round(en, 2), 't': ' '.join(x[2] for x in c)})
json.dump(res, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print('\n'.join(f"{r['s']:5.2f}-{r['e']:5.2f} {r['t']}" for r in res))
