# /// script
# requires-python = ">=3.10"
# dependencies = ["pandas", "openpyxl", "geopandas", "pyogrio", "rasterio", "pyarrow"]
# ///
"""Cruza o kit de dados da organização e imprime SÓ agregados (contagens por cota, altitude e bairro).

Uso:
    uv run geral/scripts/analise_dados.py            # lê DADOS_DIR do ambiente ou do .env
    uv run geral/scripts/analise_dados.py --salvar   # também grava historic-data/derivados/enderecos.parquet

Sem uv: pip install pandas openpyxl geopandas pyogrio rasterio pyarrow
Resultado comentado em geral/docs/analise-dados.md. Leva ~1 min (amostra o MDT em 191 mil pontos).
Nunca imprime endereço, só números e nomes de bairros e equipamentos públicos.
"""
import argparse
import os
import re
import warnings
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio

warnings.filterwarnings("ignore")
UTM = 31982  # SIRGAS 2000 / UTM 22S


def dados_dir() -> Path:
    d = os.environ.get("DADOS_DIR")
    env = Path(__file__).resolve().parent.parent / ".env"
    if not d and env.exists():
        for linha in env.read_text().splitlines():
            if linha.startswith("DADOS_DIR="):
                d = linha.split("=", 1)[1].strip()
    if not d:
        raise SystemExit("Defina DADOS_DIR (ver geral/docs/dados.md).")
    return Path(d).expanduser()


def amostra_mdt(src, gdf):
    pts = gdf.to_crs(src.crs)
    z = np.array([v[0] for v in src.sample(zip(pts.geometry.x, pts.geometry.y))], dtype="float64")
    z[(z > 1e30) | (z < -100)] = np.nan
    return z


def carregar(D: Path) -> pd.DataFrame:
    P = D / "Dados planilhas"
    cols = ["COD_UNICO_", "COD_ESPECI", "LATITUDE", "LONGITUDE"]
    t = pd.read_excel(P / "residenciais_totais_Pelotas_IBGE_2022.xlsx", usecols=cols)
    ris = pd.read_excel(P / "residencias_areas_risco_v07052024.xlsx", sheet_name="residencias_m", usecols=["COD_UNICO_"])
    ala = pd.read_excel(P / "residencias_areas_alagadas.xlsx", usecols=["COD_UNICO_"])
    t["risco"] = t.COD_UNICO_.isin(ris.COD_UNICO_)
    t["alagada"] = t.COD_UNICO_.isin(ala.COD_UNICO_)
    g = gpd.GeoDataFrame(t, geometry=gpd.points_from_xy(t.LONGITUDE, t.LATITUDE), crs=4326).to_crs(UTM)

    for c in ["2", "4"]:
        p = gpd.read_file(D / f"Dados SHP/AREAS BAIXA-Decreto25/ARE-COTA {c}M.shp").to_crs(UTM)[["Local", "geometry"]]
        j = gpd.sjoin(g[["geometry"]], p, how="left", predicate="within")
        g[f"cota{c}"] = j[~j.index.duplicated()]["Local"].fillna("fora")

    b = gpd.read_file(D / "Dados KML/Bairros.kml")
    campo = lambda s, k: (m.group(1).strip() if (m := re.search(k + r"\s+(.+?)\s{2,}", s)) else None)
    b["macro"] = b.descri____o.apply(lambda s: campo(s, "NOMEMACRO"))
    b["micro"] = b.descri____o.apply(lambda s: campo(s, "NOMEMICRO"))
    j = gpd.sjoin(g[["geometry"]], b.to_crs(UTM)[["macro", "micro", "geometry"]], how="left", predicate="within")
    j = j[~j.index.duplicated()]
    g["macro"], g["micro"] = j["macro"], j["micro"]

    with rasterio.open(D / "MDT - Modelo Digital de Terreno/mdt_50cm_2015_mosaico32bts.tif") as src:
        g["z"] = amostra_mdt(src, g)
    return g


def relatorio(g, D: Path):
    d = g[g.COD_ESPECI == "Domicílio particular"]
    print(f"Endereços: {len(g)} | domicílios particulares: {len(d)} | sem altitude (fora do MDT): {d.z.isna().sum()}")

    print("\n== Domicílios por cota")
    for nome, m in [("cota 2 m", d.cota2 != "fora"), ("cota 4 m", d.cota4 != "fora"), ("fora da cota 4 m", d.cota4 == "fora")]:
        s = d[m]
        print(f"{nome}: {len(s)} | alagaram 2024: {s.alagada.sum()} ({s.alagada.mean():.0%}) | na lista de risco: {s.risco.sum()}")
    print(d[d.cota4 != "fora"].groupby("cota4").agg(n=("z", "size"), alagou=("alagada", "sum")).to_string())

    print("\n== Domicílios por altitude (MDT)")
    for h in [1.5, 2, 2.5, 3, 3.5, 4, 5]:
        m = d.z <= h
        print(f"  <= {h} m: {m.sum():6d} | alagaram 2024: {(m & d.alagada).sum():5d}")

    print("\n== Calibração: % que alagou em 2024 por zona e faixa de altitude")
    d = d.assign(
        zona=np.select([d.cota4 == "Fora do Dique", d.cota4 == "Dentro do Dique"], ["fora do dique", "dentro do dique"], "fora da cota 4 m"),
        faixa=pd.cut(d.z, [-5, 1.5, 2, 2.5, 3, 3.5, 4, 5, 10, 200]),
    )
    c = d.groupby(["zona", "faixa"], observed=True).agg(n=("z", "size"), pct_alagou=("alagada", "mean"))
    c["pct_alagou"] = (c.pct_alagou * 100).round(0)
    print(c.to_string())

    print("\n== Alagadas fora do alcance da cota")
    print(f"alagadas fora da cota 4 m: {(d.alagada & (d.cota4 == 'fora')).sum()} de {d.alagada.sum()}")
    print(f"alagadas acima de 4 m: {(d.alagada & (d.z > 4)).sum()}")
    print(f"alagadas fora da lista de risco de 07/05/2024: {(d.alagada & ~d.risco).sum()}")
    print(d[d.alagada & (d.z > 4)].groupby("micro").size().sort_values(ascending=False).head(8).to_string())

    print("\n== Por macrorregião")
    agg = dict(dom=("z", "size"), cota4=("cota4", lambda s: (s != "fora").sum()), alagou=("alagada", "sum"),
               risco=("risco", "sum"), abaixo_3m=("z", lambda s: (s <= 3).sum()))
    print(d.groupby("macro").agg(**agg).sort_values("alagou", ascending=False).to_string())
    print("\n== Top 15 bairros por domicílios alagados")
    y = d.groupby(["macro", "micro"]).agg(**agg)
    y["pct_alagou"] = (y.alagou / y.dom * 100).round(0)
    print(y.sort_values("alagou", ascending=False).head(15).to_string())

    print("\n== Estabelecimentos na cota 4 m")
    e = g[g.COD_ESPECI != "Domicílio particular"]
    print(e[e.cota4 != "fora"].COD_ESPECI.value_counts().to_string())

    print("\n== Equipamentos públicos")
    c4 = gpd.read_file(D / "Dados SHP/AREAS BAIXA-Decreto25/ARE-COTA 4M.shp").to_crs(UTM).union_all()
    alag = g[(g.COD_ESPECI == "Domicílio particular") & g.alagada]
    casas_risco = g[(g.COD_ESPECI == "Domicílio particular") & (g.cota4 != "fora")]
    partes = []
    with rasterio.open(D / "MDT - Modelo Digital de Terreno/mdt_50cm_2015_mosaico32bts.tif") as src:
        for arq, tipo in [("ESCOLAS_ESTADUAIS", "Escola estadual"), ("ESCOLAS_MUNICIPAIS", "Escola municipal"),
                          ("ESCOLAS_PARTICULARES", "Escola particular"), ("UBS", "UBS"), ("HOSPITAIS", "Hospital")]:
            p = gpd.read_file(D / f"Dados KML/{arq}.kml").to_crs(UTM)
            p = p.assign(tipo=tipo, nome=p["NOME"], cota4=p.within(c4), z=amostra_mdt(src, p).round(1))
            p["casas_alagadas_500m"] = p.geometry.apply(lambda q: int((alag.distance(q) <= 500).sum()))
            partes.append(p[["tipo", "nome", "cota4", "z", "casas_alagadas_500m", "geometry"]])
    F = gpd.GeoDataFrame(pd.concat(partes), crs=UTM)
    print(F.groupby("tipo").agg(n=("z", "size"), cota4=("cota4", "sum"), abaixo_3m=("z", lambda s: (s <= 3).sum())).to_string())
    print(F[F.cota4 | (F.z <= 3)].drop(columns="geometry").sort_values("z").to_string(index=False))
    abrigo = F[F.tipo.str.startswith("Escola") & ~F.cota4 & (F.z > 5)]
    dist = casas_risco.geometry.apply(lambda q: abrigo.distance(q).min())
    print(f"\nEscolas candidatas a abrigo (fora da cota 4 m e acima de 5 m): {len(abrigo)}")
    print(f"Distância casa em risco -> escola candidata: mediana {dist.median():.0f} m, p90 {dist.quantile(.9):.0f} m")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--salvar", action="store_true", help="grava DADOS_DIR/derivados/enderecos.parquet")
    a = ap.parse_args()
    D = dados_dir()
    g = carregar(D)
    relatorio(g, D)
    if a.salvar:
        (D / "derivados").mkdir(exist_ok=True)
        g.drop(columns="geometry").to_parquet(D / "derivados/enderecos.parquet")
