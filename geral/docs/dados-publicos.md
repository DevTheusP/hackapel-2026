# Dados públicos de Pelotas (levantados em 12/12)

Complementam o kit da organização (`geral/docs/dados.md`). Tudo veio da internet aberta, sem login.

**Baixar:** `python3 geral/scripts/baixar_dados_publicos.py` (só Python, pula o que já existe). Para o contorno das construções: `pip install duckdb` e rode com `overture`.
**Onde fica:** `DADOS_DIR/publicos/` (padrão `historic-data/publicos/`), ignorado pelo git. GeoJSON em WGS 84, abre no Leaflet e no QGIS.

## Tamanho das casas e área urbana: `geopelotas/` (Prefeitura)
| Arquivo | Itens | O que tem |
|---|---|---|
| `lotes_individuais_area` | 84.258 | **`A_CONST` = área construída (m²)**, preenchida em 74.186 lotes (mediana 120 m², inclui comércio), e `AR_TER` = área do terreno |
| `lotes_condominio_area` | 70.471 | Unidades de condomínio. **Não usar `A_CONST` como tamanho do apartamento**: a mediana é 4.372 m², parece ser do prédio ou condomínio inteiro |
| `lotes_ocupacoes_irregulares` | 8.398 | Lotes em ocupação ou loteamento irregular |
| `edificacoes_centro_3d` | 30.018 | Contorno das edificações do centro, com altura (`Z_*`) |
| `aeis_interesse_social`, `conjuntos_habitacionais`, `loteamentos` | 137, 120, 258 | Onde fica a habitação social |
| `canais_macrodrenagem`, `subbacias`, `cursos_dagua` | 83, 7, 417 | Drenagem |
| `curvas_nivel`, `pontos_cotados` | 7.714, 55.114 | Altitude leve, alternativa ao MDT de 1 GB |
| `pavimentacao`, `logradouros`, `paradas_onibus` | 7.045, 3.207, 1.617 | Ruas, para a logística |
| `rede_agua`, `pocos_visita_esgoto`, `rede_eletrica_alta_tensao` | 17.341, 9.313, 93 | Infraestrutura |
| `unidades_saude_2026`, `escolas`, `emeis`, `areas_ubs` | 28, 111, 32, 38 | Serviços e área de cada UBS |

## Outras fontes
| Fonte | O que tem | Onde |
|---|---|---|
| IBGE Censo 2022 por setor | População, idade, domicílios, renda e entorno, 688 setores com dado | `ibge/setor_*.csv` (dicionários na pasta) |
| IBGE CNEFE 2022 | Endereços com coordenada, base do kit | `ibge/cnefe_4314407_PELOTAS.zip` |
| Atlas Digital de Desastres (S2iD) | Desastres de 1991 a 2025 com casas danificadas. **18 registros de Pelotas**; o script guarda o RS todo | `desastres/atlas_desastres_RS.csv` |
| Open-Meteo | Chuva, rajada e temperatura por dia (modelo, não estação) | `desastres/clima_diario_pelotas.csv` |
| FURG/Portos RS | **Nível da lagoa ao vivo**, em cm (referencial de Imbituba). Pelotas é `sensor_7` | `https://api-medidas-porto-7bni.onrender.com/dados/sensor_7` (e `/grafico`, últimos 5 dias) |
| UFPel LGEA | Áreas urbanas e rurais inundadas em 2024 | `outros/ufpel_lgea_*.zip` |
| OSF 3dukv | Mancha de 2024 em Rio Grande e Pelotas (satélite, 3 m) | `outros/osf_*.zip` |
| SGB | Setores de risco geológico, 2013 e 2025 | `outros/sgb_*.zip` |
| Overture Maps | Contorno de 176 mil construções (OSM, Google, Microsoft), inclusive onde não há lote cadastrado | `overture/edificacoes.parquet` |

## Para que serve em cada ideia
- **Estoque e telhas (ideia 2):** a área construída vira quantidade de telha por casa. O Atlas do RS dá casas danificadas por tipo de evento.
- **Logística (ideia 3):** ruas, pavimentação e área de cada casa dão carga e rota.
- **Aviso (ideia 1):** renda e idade por setor, área da UBS e nível da lagoa ao vivo.

## Cuidados
- **Licença do GeoPelotas:** autoriza reprodução sem fins lucrativos, citando a fonte. **Uso comercial exige consentimento da Prefeitura.** Não redistribuir esses arquivos no repo nem no .zip. No pitch: o cliente é a própria Prefeitura, dona do dado.
- Lotes: cadastro de dez/2021 publicado em 2022. Não mostra obra posterior.
- `A_CONST` é área construída, não de telhado: em sobrado o telhado é menor.
- **Não existe fonte pública do material do telhado.** Precisa de vistoria, autocadastro ou estimativa.
- Atlas de Pelotas: em vários eventos o dano só aparece no texto e o número vem zerado (ex.: 13/07/2023, 162 telhados no texto e 0 na coluna). Não vai até o granizo de agosto de 2026.
- API da lagoa: não documentada, pode sair do ar. Usar com valor de reserva na demo.
- O script não baixa inscrição fiscal, endereço do lote nem contato de pessoa.
- Licenças do Overture, OSF, UFPel, SGB e Atlas: [confirmar] antes de redistribuir.
