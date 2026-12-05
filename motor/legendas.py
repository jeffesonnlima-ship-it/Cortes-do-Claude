# Gera legendas (1-3 palavras) a partir dos tempos por palavra do Whisper, com correções de grafia.
# uso: python3 legendas.py projetos/X/words.json projetos/X/captions.json [projetos/X/fix.json]
# fix.json: {"palavra": "correção"} e {"__merge__": [["Morsi","de","Efendi","Mursyid Effendi"], ...]}
import json, sys, re
W = json.load(open(sys.argv[1]))
fix = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
merges = fix.pop('__merge__', [])
out = []; i = 0
while i < len(W):
    s, e, w = W[i]
    done = False
    for mg in merges:
        n = len(mg) - 1
        if [x[2].strip(',.!?') for x in W[i:i + n]] == mg[:n]:
            out.append([s, W[i + n - 1][1], mg[n] + (W[i + n - 1][2][-1] if W[i + n - 1][2][-1] in ',.!?' and mg[n][-1] not in ',.!?' else '')]); i += n; done = True; break
    if done: continue
    m = re.fullmatch(r'-(\d+)([,.!?]?)', w)
    if m and out and out[-1][2].isdigit():  # "2" "-2," -> "2 a 2,"
        mid = (out[-1][1] + s) / 2
        out.append([mid, s, 'a']); out.append([s, e, m.group(1) + m.group(2)]); i += 1; continue
    out.append([s, e, fix.get(w, w)]); i += 1
chunks = []; cur = []
for s, e, w in out:
    if cur and (len(cur) >= 3 or cur[-1][2][-1] in ',.!?…:' or s - cur[-1][1] > 0.35 or len(' '.join(x[2] for x in cur + [[0, 0, w]])) > 16):
        chunks.append(cur); cur = []
    cur.append([s, e, w])
chunks.append(cur)
res = []
for j, c in enumerate(chunks):
    st = c[0][0]; en = chunks[j + 1][0][0] if j + 1 < len(chunks) else c[-1][1] + 0.6
    res.append({'s': round(st, 2), 'e': round(min(en, c[-1][1] + 0.6), 2), 't': ' '.join(x[2] for x in c)})
json.dump(res, open(sys.argv[2], 'w'), ensure_ascii=False)
print('\n'.join(f"{r['s']:5.2f}-{r['e']:5.2f} {r['t']}" for r in res))
