"""Baixa dados públicos de Pelotas para DADOS_DIR/publicos (pasta ignorada pelo git).

Uso: python3 geral/scripts/baixar_dados_publicos.py [geopelotas] [ibge] [desastres] [outros] [overture]
Sem argumento, baixa tudo menos overture. Pula o que já existe. Só biblioteca padrão
(overture também precisa de: pip install duckdb).
Fontes, licenças e limites: geral/docs/dados-publicos.md
"""
import csv
import io
import json
import os
import sys
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

RAIZ = Path(__file__).resolve().parents[2]  # raiz do repo (o script fica em geral/scripts/)
DEST = Path(os.environ.get("DADOS_DIR") or RAIZ / "historic-data") / "publicos"
MUN = "4314407"  # Pelotas

ARCGIS = "https://services7.arcgis.com/eZCVR8OCOrxMQJ75/arcgis/rest/services/"
# arquivo de saída: (serviço, camada)
CAMADAS = {
    # lotes e casas
    "lotes_individuais_area": ("lotes_nao_fracionados_sanep", 0),
    "lotes_condominio_area": ("lotes_fracionados_sanep", 0),
    "lotes_ocupacoes_irregulares": ("ocupacoes", 0),
    "edificacoes_centro_3d": ("edificações_centro_3D", 0),
    "densidade_area_construida": ("densidade_area_construida", 0),
    "loteamentos": ("loteamentos", 0),
    "conjuntos_habitacionais": ("parel_conjuntos_habitacionais", 0),
    "novos_empreendimentos": ("novos_empreend", 0),
    "aeis_interesse_social": ("3pd_aeis", 0),
    "vazios_urbanos": ("3pd_vazios_urbanos", 0),
    # divisões
    "perimetro_urbano": ("perimetro_urbano", 1),
    "microrregioes": ("micro_regioes", 0),
    "iptu_por_microrregiao": ("iptu_regiao_micro_2021", 0),
    "areas_ubs": ("areas_sms_ubs", 0),
    # ruas, redes e serviços
    "pavimentacao": ("pavimentacao", 0),
    "logradouros": ("eixos_viarios_nomes_logradouros", 0),
    "paradas_onibus": ("pm_05_paradas_onibus", 0),
    "rede_agua": ("rede_agua2", 0),
    "rede_esgoto": ("rede_esgoto_dis", 0),
    "pocos_visita_esgoto": ("rede_pv_esgoto", 0),
    "saneamento_unidades": ("saneamento", 0),
    "rede_eletrica_alta_tensao": ("rede_eletrica_alta_tensao", 0),
    "unidades_saude_2026": ("Unidades_saude_sas", 0),
    "escolas": ("escolas", 0),
    "emeis": ("EMEIs", 0),
    # água e terreno
    "canais_macrodrenagem": ("Bacia_Pelotas", 4),
    "subbacias": ("Bacia_Pelotas", 3),
    "areas_verdes": ("Bacia_Pelotas", 5),
    "cursos_dagua": ("cursos_e_corpos_dagua", 0),
    "hidrologia_linhas": ("meio_fisico_hidrologia_polylines", 0),
    "curvas_nivel": ("curvas_niveis", 0),
    "pontos_cotados": ("pontos_cotados_elevacao", 0),
    "solos": ("solos_2", 0),
    "geologia": ("geologia", 0),
}
# não baixamos identificador fiscal, endereço do lote nem contato de pessoa
FORA = {"INSCRICAO", "ENDERECO", "DIRETOR", "EMAIL", "FOTO"}

FTP = "https://ftp.ibge.gov.br/"
CENSO = FTP + "Censos/Censo_Demografico_2022/"
SETOR = CENSO + "Agregados_por_Setores_Censitarios/"
IBGE_ZIPS = {
    "setor_basico": SETOR + "Agregados_por_Setor_csv/Agregados_por_setores_basico_BR_20260520.zip",
    "setor_domicilio1": SETOR + "Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio1_BR_20261021.zip",
    "setor_domicilio2": SETOR + "Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio2_BR_20250417.zip",
    "setor_domicilio3": SETOR + "Agregados_por_Setor_csv/Agregados_por_setores_caracteristicas_domicilio3_BR_20250417.zip",
    "setor_demografia": SETOR + "Agregados_por_Setor_csv/Agregados_por_setores_demografia_BR.zip",
    "setor_renda": CENSO + "Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/Agregados_por_setores_renda_responsavel_BR_20260508_csv.zip",
    "setor_entorno": CENSO + "Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/Agregados_por_Setor_csv/Agregados_por_setores_entorno_domic%c3%adlios_BR.zip",
}
IBGE_ARQUIVOS = {
    "dicionario_setores.xlsx": SETOR + "dicionario_de_dados_agregados_por_setores_censitarios_20261113.xlsx",
    "dicionario_renda.xlsx": CENSO + "Agregados_por_Setores_Censitarios_Rendimento_do_Responsavel/dicionario_de_dados_renda_responsavel_20260508.xlsx",
    "dicionario_entorno.zip": CENSO + "Agregados_por_Setores_Censitarios_Caracteristicas_urbanisticas_do_entorno_dos_domicilios/dicionarios_de_dados_entorno.zip",
    "RS_setores_CD2022.gpkg": SETOR + "malha_com_atributos/setores/gpkg/UF/RS/RS_setores_CD2022.gpkg",
}
CNEFE = FTP + "Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/"
IBGE_ARQUIVOS["cnefe_4314407_PELOTAS.zip"] = CNEFE + "Municipio/43_RS/4314407_PELOTAS.zip"
IBGE_ARQUIVOS["cnefe_dicionario.xls"] = CNEFE + "Dicionario_CNEFE_Censo_2022.xls"
ATLAS = "https://atlasdigital.mdr.gov.br/arquivos/2026/BD_Atlas_1991_2025_v1.1_2026.08.06_Consolidado.csv"
CLIMA = ("https://archive-api.open-meteo.com/v1/archive?latitude=-31.76&longitude=-52.34&start_date=1991-01-01"
         "&end_date=2026-11-30&daily=precipitation_sum,wind_gusts_10m_max,temperature_2m_min,temperature_2m_max"
         "&timezone=America/Sao_Paulo&format=csv")
OVERTURE = "s3://overturemaps-us-west-2/release/2026-11-18.0/theme=buildings/type=building/*"
OUTROS = {
    "ufpel_lgea_areas_inundadas_2024.zip": "https://wp.ufpel.edu.br/lgea/files/2025/02/Mapa_areas_Urbanas_e_Rurais_Pelotas_Inundadas_Evento_2024.zip",
    "osf_mancha_rg_pelotas_planet.zip": "https://osf.io/download/8sv5a/",
    "osf_area_diretamente_atingida.zip": "https://osf.io/download/bw62a/",
    "sgb_risco_2013_sig.zip": "https://rigeo.sgb.gov.br/bitstreams/35b969e1-476d-42af-8e0f-d8e194f0d461/download",
    "sgb_risco_2013_b.zip": "https://rigeo.sgb.gov.br/bitstreams/7857f62b-5de1-42b3-88d4-addaebfd558a/download",
    "sgb_risco_2025_a.zip": "https://rigeo.sgb.gov.br/bitstreams/28ec4e22-6b94-430b-ac9a-327008299feb/download",
    "sgb_risco_2025_b.zip": "https://rigeo.sgb.gov.br/bitstreams/b9d69032-2d33-4295-add1-6f34395f29a2/download",
}


def abrir(url, dados=None, tentativas=5):
    for i in range(tentativas):
        try:
            req = Request(url, data=dados, headers={"User-Agent": "Mozilla/5.0"})
            return urlopen(req, timeout=180)
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(2 * (i + 1))


def pegar_json(url, params, tentativas=5):
    for i in range(tentativas):
        try:
            d = json.load(abrir(url + "?" + urlencode(params)))
            if "error" not in d:
                return d
            erro = d["error"]
        except Exception as e:
            erro = e
        time.sleep(2 * (i + 1))
    raise RuntimeError(erro)


def baixar_arquivo(url, dest):
    if dest.exists():
        return f"já existe   {dest.name}"
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_name(dest.name + ".parcial")
    with abrir(url) as r, open(tmp, "wb") as f:
        while bloco := r.read(1 << 20):
            f.write(bloco)
    tmp.rename(dest)
    return f"ok {dest.stat().st_size / 1e6:8.1f} MB  {dest.name}"


def camada(nome):
    dest = DEST / "geopelotas" / f"{nome}.geojson"
    if dest.exists():
        return f"já existe   {dest.name}"
    servico, n = CAMADAS[nome]
    base = f"{ARCGIS}{quote(servico)}/FeatureServer/{n}"
    meta = pegar_json(base, {"f": "json"})
    oid = meta.get("objectIdField") or "FID"
    campos = ",".join(c["name"] for c in meta["fields"] if c["name"] not in FORA)
    total = pegar_json(base + "/query", {"where": "1=1", "returnCountOnly": "true", "f": "json"})["count"]
    feicoes = []
    while len(feicoes) < total:
        pagina = pegar_json(base + "/query", {
            "where": "1=1", "outFields": campos, "outSR": 4326, "orderByFields": oid,
            "resultOffset": len(feicoes), "resultRecordCount": 2000, "f": "geojson"})["features"]
        if not pagina:
            break
        feicoes += pagina
    if len(feicoes) != total:
        raise RuntimeError(f"veio {len(feicoes)} de {total}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps({"type": "FeatureCollection", "features": feicoes}, ensure_ascii=False))
    return f"ok {total:8d} itens  {dest.name}"


def ibge_setor(nome):
    """Baixa o CSV do Brasil inteiro e guarda só os setores de Pelotas."""
    dest = DEST / "ibge" / f"{nome}.csv"
    if dest.exists():
        return f"já existe   {dest.name}"
    z = zipfile.ZipFile(io.BytesIO(abrir(IBGE_ZIPS[nome]).read()))
    arq = next(n for n in z.namelist() if n.lower().endswith(".csv"))
    dest.parent.mkdir(parents=True, exist_ok=True)
    texto = io.TextIOWrapper(z.open(arq), encoding="latin-1", newline="")
    leitor = csv.reader(texto, delimiter=";")
    cabecalho = next(leitor)
    linhas = [l for l in leitor if any(c.startswith(MUN) and len(c) >= 15 for c in l[:2])]
    if not linhas:
        raise RuntimeError("nenhum setor de Pelotas encontrado")
    with open(dest, "w", newline="", encoding="utf-8") as f:
        csv.writer(f, delimiter=";").writerows([cabecalho] + linhas)
    return f"ok {len(linhas):8d} setores  {dest.name}"


def atlas_rs():
    """Atlas Digital de Desastres (S2iD) 1991-2025, só os registros do RS."""
    dest = DEST / "desastres" / "atlas_desastres_RS.csv"
    if dest.exists():
        return f"já existe   {dest.name}"
    texto = io.TextIOWrapper(abrir(ATLAS), encoding="latin-1", newline="")
    leitor = csv.DictReader(texto, delimiter=";")
    linhas = [l for l in leitor if l["Sigla_UF"] == "RS"]
    dest.parent.mkdir(parents=True, exist_ok=True)
    with open(dest, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, leitor.fieldnames, delimiter=";", extrasaction="ignore")
        w.writeheader()
        w.writerows(linhas)
    return f"ok {len(linhas):8d} registros  {dest.name}"


def overture():
    """Contorno das construções (OSM + Google + Microsoft) na área urbana e nas praias."""
    import duckdb
    dest = DEST / "overture" / "edificacoes.parquet"
    if dest.exists():
        return f"já existe   {dest.name}"
    dest.parent.mkdir(parents=True, exist_ok=True)
    c = duckdb.connect()
    c.execute("INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
    c.execute(f"""COPY (SELECT id, class, height, num_floors, sources[1].dataset AS fonte, geometry
        FROM read_parquet('{OVERTURE}') WHERE bbox.xmin BETWEEN -52.50 AND -52.05
        AND bbox.ymin BETWEEN -31.86 AND -31.62) TO '{dest}' (FORMAT parquet)""")
    n = c.execute(f"SELECT count(*) FROM '{dest}'").fetchone()[0]
    return f"ok {n:8d} construções  {dest.name}"


def rodar(f, itens, n):
    falhas = 0

    def um(args):
        try:
            return True, f(*args)
        except Exception as e:
            return False, f"FALHOU  {args[0] if args else f.__name__}: {e}"

    with ThreadPoolExecutor(n) as p:
        for ok, msg in p.map(um, itens):
            falhas += not ok
            print(msg, flush=True)
    return falhas


if __name__ == "__main__":
    quais = sys.argv[1:] or ["geopelotas", "ibge", "desastres", "outros"]
    falhas = 0
    if "geopelotas" in quais:
        falhas += rodar(camada, [(c,) for c in CAMADAS], 3)
    if "ibge" in quais:
        falhas += rodar(ibge_setor, [(c,) for c in IBGE_ZIPS], 3)
        falhas += rodar(baixar_arquivo, [(u, DEST / "ibge" / n) for n, u in IBGE_ARQUIVOS.items()], 2)
    if "desastres" in quais:
        falhas += rodar(atlas_rs, [()], 1)
        falhas += rodar(baixar_arquivo, [(CLIMA, DEST / "desastres" / "clima_diario_pelotas.csv")], 1)
    if "overture" in quais:
        falhas += rodar(overture, [()], 1)
    if "outros" in quais:
        falhas += rodar(baixar_arquivo, [(u, DEST / "outros" / n) for n, u in OUTROS.items()], 3)
    print(f"\nPasta: {DEST}\nFalhas: {falhas}")
    sys.exit(bool(falhas))
