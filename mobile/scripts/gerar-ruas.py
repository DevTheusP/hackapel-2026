"""Embute no app a malha de ruas de Pelotas para calcular rota sem internet.

Fonte: Overture Maps, tema transportation (OpenStreetMap e TomTom, licença ODbL-1.0), no mesmo
recorte de assets/mapa/pelotas.pmtiles. Só roda quando for atualizar as ruas.
Uso: pip install duckdb && python3 scripts/gerar-ruas.py [trechos.json já baixado]

Saída, src/mapa/ruas.gerado.ts: JSON com `nomes`, `nos` (lon, lat em 1e-5 grau, em diferenças)
e `trechos` [no a, no b, nome (-1 = sem), marcas, pontos do meio em diferenças].
Marcas: 1 carro a→b, 2 carro b→a, 4 a pé, 8 particular. Velocidade do carro: marcas >> 4 (km/h).
"""
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

RELEASE = "2026-11-18.0"
OESTE, SUL, LESTE, NORTE = -52.46, -31.83, -52.19, -31.67
SAIDA = Path(__file__).resolve().parents[1] / "src" / "mapa" / "ruas.gerado.ts"

# km/h de referência para escolher o caminho de carro; não aparece na tela [estimativa]
VELOCIDADE = {"motorway": 80, "trunk": 70, "primary": 50, "secondary": 45, "tertiary": 40,
              "unclassified": 30, "residential": 30, "living_street": 15, "service": 15,
              "unknown": 20, "track": 15}
SEM_PEDESTRE = {"motorway"}


def baixar():
    import duckdb
    c = duckdb.connect()
    c.execute("INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
    linhas = c.execute(f"""SELECT to_json({{'class': class, 'nome': names.primary, 'connectors': connectors,
        'access_restrictions': access_restrictions, 'geo': ST_AsGeoJSON(geometry)}})
        FROM read_parquet('s3://overturemaps-us-west-2/release/{RELEASE}/theme=transportation/type=segment/*')
        WHERE subtype = 'road' AND bbox.xmax > {OESTE} AND bbox.xmin < {LESTE}
        AND bbox.ymax > {SUL} AND bbox.ymin < {NORTE}""").fetchall()
    return [json.loads(x) for (x,) in linhas]


def marcas(s):
    """Quem passa no trecho. Restrição que vale só num pedaço é aplicada ao trecho todo."""
    carro = s["class"] in VELOCIDADE
    ida = volta = carro
    pe = s["class"] not in SEM_PEDESTRE
    particular = False
    for r in s["access_restrictions"] or []:
        q = r.get("when") or {}
        modos = q.get("mode")
        do_carro = not modos or {"motor_vehicle", "car", "vehicle"} & set(modos)
        if "as_private" in (q.get("recognized") or []):
            particular = True
        elif r["access_type"] != "denied" or q.get("vehicle") or q.get("during"):
            continue
        elif q.get("heading"):
            if do_carro and q["heading"] == "backward":
                volta = False
            elif do_carro:
                ida = False
        else:
            if do_carro:
                ida = volta = False
            if not modos or "foot" in modos:
                pe = False
    return ida * 1 | volta * 2 | pe * 4 | particular * 8 | VELOCIDADE.get(s["class"], 0) << 4


def maior_grupo(n, arestas):
    """Maior conjunto de nós em que dá para ir e voltar entre todos (Kosaraju, sem recursão)."""
    ida, volta = defaultdict(list), defaultdict(list)
    for a, b in arestas:
        ida[a].append(b)
        volta[b].append(a)
    visto, ordem = set(), []
    for r in range(n):
        if r in visto:
            continue
        visto.add(r)
        pilha = [(r, iter(ida[r]))]
        while pilha:
            no, viz = pilha[-1]
            prox = next((v for v in viz if v not in visto), None)
            if prox is None:
                ordem.append(no)
                pilha.pop()
            else:
                visto.add(prox)
                pilha.append((prox, iter(ida[prox])))
    visto, melhor = set(), set()
    for r in reversed(ordem):
        if r in visto:
            continue
        visto.add(r)
        grupo, pilha = {r}, [r]
        while pilha:
            for v in volta[pilha.pop()]:
                if v not in visto:
                    visto.add(v)
                    grupo.add(v)
                    pilha.append(v)
        if len(grupo) > len(melhor):
            melhor = grupo
    return melhor


def diferencas(pontos, de=(0, 0)):
    saida = []
    for p in pontos:
        saida += [p[0] - de[0], p[1] - de[1]]
        de = p
    return saida


def main():
    segs = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else baixar()
    indice, nos, nomes, trechos = {}, [], {}, []
    for s in segs:
        geo = s["geo"] if isinstance(s["geo"], dict) else json.loads(s["geo"])
        pts = geo["coordinates"]
        if not any(OESTE <= x <= LESTE and SUL <= y <= NORTE for x, y in pts):
            continue
        kx = math.cos(math.radians(pts[0][1]))
        acumulado = [0.0]
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            acumulado.append(acumulado[-1] + math.hypot((x2 - x1) * kx, y2 - y1))
        total = acumulado[-1]
        if not total:
            continue
        inteiros = [(round(x * 1e5), round(y * 1e5)) for x, y in pts]
        # Corta nos cruzamentos: cada conector do Overture cai num vértice da linha
        cortes = {}
        for c in s["connectors"]:
            i = min(range(len(pts)), key=lambda k: abs(acumulado[k] / total - c["at"]))
            no = indice.setdefault(c["connector_id"], len(nos))
            if no == len(nos):
                nos.append(inteiros[i])
            cortes[i] = no
        nome = nomes.setdefault(s["nome"], len(nomes)) if s["nome"] else -1
        m = marcas(s)
        ordem = sorted(cortes)
        for i, j in zip(ordem, ordem[1:]):
            trechos.append([cortes[i], cortes[j], nome, m, inteiros[i + 1:j]])

    # Tira pedaços soltos: todo ponto de partida alcança todo destino, a pé e de carro
    a_pe = maior_grupo(len(nos), [x for a, b, _, m, _ in trechos if m & 4 for x in ((a, b), (b, a))])
    carro = maior_grupo(len(nos), [x for a, b, _, m, _ in trechos
                                   for x in ([(a, b)] if m & 1 else []) + ([(b, a)] if m & 2 else [])])
    bons = []
    for a, b, nome, m, meio in trechos:
        if not (a in a_pe and b in a_pe):
            m &= ~4
        if not (a in carro and b in carro):
            m &= ~3
        if m & 7:
            bons.append([a, b, nome, m, diferencas(meio, nos[a])])
    dados = json.dumps({"nomes": list(nomes), "nos": diferencas(nos), "trechos": bons},
                       ensure_ascii=False, separators=(",", ":"))
    SAIDA.write_text(
        "// Gerado por scripts/gerar-ruas.py. Não edite à mão.\n"
        f"// Ruas de Pelotas: Overture Maps {RELEASE}, © colaboradores do OpenStreetMap e TomTom (ODbL-1.0).\n"
        f"export const RUAS = {json.dumps(dados, ensure_ascii=False)};\n", encoding="utf-8")
    print(f"{len(nos)} cruzamentos, {len(bons)} de {len(trechos)} trechos, {SAIDA.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
