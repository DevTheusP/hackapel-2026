# Mapa dos dados

Os arquivos ficam em `dados/`, que está no `.gitignore`: **nunca commitar**. No código, leia por `DADOS_DIR=./dados`.
Coordenadas: KML e planilhas em lat/long (WGS 84). SHP e MDT em **SIRGAS 2000 / UTM 22S (EPSG:31982)**, que é o sistema para medir distância e área em metros.

## Endereços: `dados/Dados planilhas/` (Censo IBGE 2022, CNEFE)
As 3 planilhas têm as mesmas colunas. Cada linha é um endereço, **não uma pessoa** (não tem idade, renda nem quem mora).

| Arquivo | Linhas | O que é |
|---|---|---|
| `residenciais_totais_Pelotas_IBGE_2022.xlsx` | 191.829 | Todos os endereços da cidade |
| `residencias_areas_alagadas.xlsx` | 11.915 | Endereços dentro das áreas que alagaram em 2024 |
| `residencias_areas_risco_v07052024.xlsx` | 33.923 | Endereços no mapa de risco de 07/05/2024 |

Colunas que importam:
- `COD_UNICO_`: id do endereço. Use para tirar duplicatas.
- `LATITUDE` e `LONGITUDE`: posição do endereço.
- `ENDERECO_C`, `NOM_SEGLOG` (rua), `NUM_ENDERE`, `CEP`: endereço.
- `COD_ESPECI`: tipo do endereço. **Para contar casas, filtre `"Domicílio particular"`** (165.896 na cidade, 10.680 nas áreas alagadas, 29.651 no mapa de risco).
- `NV_GEO_COO`: precisão da coordenada. 1 é exata, 2 indica apartamentos no mesmo ponto e de 3 a 6 é estimativa.
- `DSC_ESTABE`: nome do estabelecimento, quando o endereço é UBS, escola, igreja etc.

## Áreas: `dados/Dados KML/` (polígonos)
| Arquivo | Itens | O que é |
|---|---|---|
| `areas_baixas_Cota2M.kml` | 17 | Terreno de 0 a 2 m (Decreto 7.072/2025). Campos: `Elevacao` e `Local` (dentro ou fora do dique) |
| `areas_baixas_Cota4M.kml` | 77 | Terreno de 2 a 4 m. Para ter "abaixo de 4 m", some com o de 2 m |
| `(complementação) Mapa Alagadas em Pelotas.kmz` | 34 | Relatos de campo de 2024 (28 áreas e 6 pontos), com `descrição` dizendo de onde veio a água (lagoa, esgoto, banhado) |
| `Bairros.kml` | 107 | Microrregiões (códigos como `TV.2.2`) |
| `macroregioes.kml` | 7 | Macrorregiões |
| `patrimonio_historico_Pelotas.kml` | 1.823 | Lotes de patrimônio histórico |

Os mesmos polígonos de cota estão em `dados/Dados SHP/AREAS BAIXA-Decreto25/` (SHP, em metros).

## Serviços: `dados/Dados KML/` (pontos)
| Arquivo | Itens | Campos úteis |
|---|---|---|
| `UBS.kml` | 37 | `NOME` e endereço |
| `HOSPITAIS.kml` | 6 | `NOME` e `ATIVIDADE` |
| `ESCOLAS_MUNICIPAIS.kml` | 37 | `NOME` e endereço |
| `ESCOLAS_ESTADUAIS.kml` | 49 | `NOME`, `TOTAL_VAGA` e `TELEFONE` (o PDF dizia que não tinha; aqui tem) |
| `ESCOLAS_PARTICULARES.kml` | 16 | `NOME`, `TOTAL_VAGA` e vagas por nível |
| `residencias_area_alagada.kml` | 11.915 | Os mesmos endereços alagados da planilha, como pontos no mapa |

## Terreno: `dados/MDT - Modelo Digital de Terreno/`
- `mdt_50cm_2015_mosaico32bts.tif` (**1,1 GB**): altitude do chão a cada 50 cm (LIDAR 2015).
- **É o dado-chave da nossa ideia:** com ele dá para saber a altura de **cada endereço** e simular qualquer nível de água (2,5 m, 3,1 m...), não só as faixas fixas de 2 e 4 m.
- Pesado demais para abrir inteiro. Leia só os pontos que precisar (rasterio `sample`) e salve a altura de cada endereço num CSV uma vez.

## Como usar (Python)
```python
import geopandas as gpd, pandas as pd

casas = pd.read_excel("dados/Dados planilhas/residenciais_totais_Pelotas_IBGE_2022.xlsx")
casas = casas[casas.COD_ESPECI == "Domicílio particular"]
casas = gpd.GeoDataFrame(casas, crs=4326, geometry=gpd.points_from_xy(casas.LONGITUDE, casas.LATITUDE))

cota2 = gpd.read_file("dados/Dados KML/areas_baixas_Cota2M.kml")
expostas = gpd.sjoin(casas, cota2, predicate="within").drop_duplicates("COD_UNICO_")
print(len(expostas), "casas de 0 a 2 m")
```

Altura de cada casa pelo MDT:
```python
import rasterio
with rasterio.open("dados/MDT - Modelo Digital de Terreno/mdt_50cm_2015_mosaico32bts.tif") as mdt:
    pts = casas.to_crs(31982)
    casas["altura_m"] = [v[0] for v in mdt.sample(zip(pts.geometry.x, pts.geometry.y))]
casas[["COD_UNICO_", "LATITUDE", "LONGITUDE", "altura_m"]].to_csv("dados/casas_altura.csv", index=False)
# o slider da demo vira: casas[casas.altura_m < nivel_previsto]
```

Sem programar: KML, KMZ e SHP abrem no QGIS ou no geojson.io. Os XLSX abrem em qualquer planilha.

## Cuidados
- Endereço não é pessoa: não diz quem é idoso, acamado ou usa oxigênio. Esse dado tem que vir de cadastro (agentes, NUPDECs, saúde).
- Um prédio é um ponto só, com vários apartamentos. Uma casa com comércio aparece em duas linhas: use `COD_UNICO_`.
- Cota não é simulação de cheia: não considera vento, chuva nem falha do dique.
- O mapa de risco de 2024 incluiu toda a área atrás do dique, por falta de dados sobre ele.
