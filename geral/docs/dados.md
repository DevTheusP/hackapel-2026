# Dados da organização: como cada um organiza na sua máquina

Instrução para a pessoa **e para a IA** de cada integrante. Sigam igual para que `DADOS_DIR` aponte para o mesmo layout em todos os PCs.

## Regras (AGENTS.md, regra 5)
- Os dados ficam em `historic-data/`, na **raiz do repo** (ao lado do `AGENTS.md`). Essa pasta está no `.gitignore` e nunca vai para o GitHub.
- **Não commitar** e **não colar o conteúdo em IA na nuvem** (ChatGPT, Claude web etc.). A IA pode ler nomes de arquivos, colunas e contagens para escrever código, mas não pode despejar linhas de dado em prompt.
- O `.gitignore` bloqueia `historic-data/`, as pastas abaixo e `*.tif`, `*.ovr`, `*.tfw`, `*.kmz` e `*.zip`. Mesmo assim, use só `git add <arquivo>` e confira o `git status` antes de commitar.
- Sem `DADOS_DIR`, o produto roda com o seed sintético.

## Passo a passo
1. Baixe os 4 zips do drive da organização (Dados KML, Dados SHP, Dados planilhas e MDT - Modelo Digital de Terreno).
2. Extraia todos na mesma pasta:
   ```bash
   cd <raiz do repo>          # pasta onde está o AGENTS.md
   mkdir -p historic-data
   R="$PWD"
   cd ~/Downloads
   for f in "Dados KML-"*.zip "Dados SHP-"*.zip "Dados planilhas-"*.zip "MDT - Modelo Digital de Terreno-"*.zip; do
     unzip -q -n "$f" -d "$R/historic-data"
   done
   ```
   No Windows, extraia em `<raiz do repo>\historic-data\` mantendo os nomes das pastas.
3. No seu `.env`, que é local e não vai ao git:
   ```
   DADOS_DIR=/caminho/absoluto/do/repo/historic-data
   ```
   Use sempre o caminho absoluto, sem `~`. No Windows, por exemplo, `C:/Users/<você>/<pasta do repo>/historic-data`.
4. Confira se ficou igual à árvore abaixo, com os mesmos nomes de pasta e de arquivo e sem renomear nada.

## Layout esperado
```
<raiz do repo>/historic-data/
├── Dados KML/                                   (15 MB)
│   ├── areas_baixas_Cota2M.kml (+ .qmd)
│   ├── areas_baixas_Cota4M.kml
│   ├── Bairros.kml
│   ├── macroregioes.kml
│   ├── (complementação) Mapa Alagadas em Pelotas.kmz
│   ├── residencias_area_alagada.kml
│   ├── ESCOLAS_ESTADUAIS.kml
│   ├── ESCOLAS_MUNICIPAIS.kml
│   ├── ESCOLAS_PARTICULARES.kml
│   ├── HOSPITAIS.kml
│   ├── UBS.kml
│   └── patrimonio_historico_Pelotas.kml
├── Dados SHP/                                   (496 KB)
│   └── AREAS BAIXA-Decreto25/
│       ├── ARE-COTA 2M.{shp,shx,dbf,prj,cpg,idx,sbn,sbx}
│       └── ARE-COTA 4M.{shp,shx,dbf,prj,cpg,idx,sbn,sbx}
├── Dados planilhas/                             (16 MB)
│   ├── residenciais_totais_Pelotas_IBGE_2022.xlsx
│   ├── residencias_areas_alagadas.xlsx
│   └── residencias_areas_risco_v07052024.xlsx
└── MDT - Modelo Digital de Terreno/             (1,4 GB)
    ├── mdt_50cm_2015_mosaico32bts.tif
    ├── mdt_50cm_2015_mosaico32bts.tif.ovr
    ├── mdt_50cm_2015_mosaico32bts.tif.aux.xml
    └── mdt_50cm_2015_mosaico32bts.tfw
```

## O que é cada coisa
| Dado | Uso provável |
|---|---|
| Áreas baixas cota 2 m / 4 m (KML e SHP, Decreto 25) | Polígonos de risco de alagamento |
| Mapa Alagadas (KMZ) e `residencias_area_alagada` | O que de fato alagou e as casas atingidas |
| Bairros e macrorregiões | Agregar indicadores por região |
| Escolas, hospitais e UBS | Pontos de apoio, abrigos e serviços em risco |
| Patrimônio histórico | Bens culturais em área de risco |
| Planilhas (IBGE 2022, áreas alagadas, áreas de risco) | Contagem de residências e população exposta |
| MDT 50 cm (2015, GeoTIFF) | Altitude do terreno, para simular a cota de cheia. É pesado: no código, use recorte ou a versão reduzida (`.ovr`) e nunca carregue o arquivo inteiro |

## Para a IA de cada um
- Leia os arquivos sempre via `DADOS_DIR` e nunca com caminho fixo.
- Se precisar de uma versão leve para a demo (GeoJSON simplificado, CSV agregado por bairro), gere com um script em `geral/scripts/`. A saída derivada vai para dentro de `historic-data/`, que é ignorada pelo git. Só entra no repo depois de **agregada ou anonimizada**, sem endereço nem nome de pessoa, e com combinação no grupo.
- Ferramentas livres para ler: `geopandas`/`fiona` (SHP e KML), `rasterio` (TIF), `openpyxl`/`pandas` (XLSX) e Leaflet no front.
