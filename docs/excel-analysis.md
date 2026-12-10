# Auditoría del Excel del campeonato

Fuente local `reference/Campeonato Ring Racers (2).xlsx`. El nombre incluye el sufijo `(2)` en el workspace. SHA-256 `8ade5dd3bc2e55a07ba97a14eb2b9bb4008c39ab5a17bd2d2e670d80e451a197`.

Se inspeccionó el paquete OOXML en modo de lectura. Se recorrieron las 21 hojas visibles, las cadenas compartidas, los valores, las fórmulas con sus cachés, las combinaciones, las relaciones de los dibujos y las 90 imágenes PNG del paquete. Se revisaron visualmente las miniaturas de los medios y capturas a tamaño de lectura. Los recortes y las anclas permiten identificar el contenido de las imágenes reutilizadas. El libro no se recalculó ni se guardó desde Excel.

## Inventario de hojas

| Hoja            | Rango   | Combinaciones | Fórmulas | Imágenes ancladas | Contenido                                                                                        |
| --------------- | ------- | ------------: | -------: | ----------------: | ------------------------------------------------------------------------------------------------ |
| REGLAMENTO      | A1:O23  |             9 |        0 |                 3 | `A10` confirma la escala de puntos del 1.º al 10.º.                                              |
| ASSETS          | A1      |             0 |        0 |                48 | Biblioteca gráfica flotante sin celdas de datos.                                                 |
| ESCUDERÍAS      | A1:X55  |            94 |        0 |                78 | 26 corredores en `R3:R53` y 13 escuderías identificables visualmente.                            |
| Palmarés        | B1:O42  |            85 |        0 |                83 | Nueve trofeos de piloto, nueve de constructor y 14 pictogramas de eliminación según los dibujos. |
| Historia        | B1:S43  |            84 |        0 |                63 | Podios de las ocho copas y paneles de los cuatro circuitos emblemáticos.                         |
| COPA 8          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA8 | B1:AJ63 |            22 |        2 |                70 | Clasificación final y cuatro capturas acumuladas.                                                |
| COPA 7          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA7 | B1:AJ63 |            22 |        2 |                67 | Clasificación final y tres capturas acumuladas.                                                  |
| COPA 6          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA6 | B1:AJ63 |            22 |        2 |                71 | Clasificación final y cuatro capturas acumuladas.                                                |
| COPA 5          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA5 | B1:AJ63 |            22 |        2 |                72 | Clasificación final y cuatro capturas acumuladas.                                                |
| COPA 4          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA4 | B1:AJ63 |            22 |        2 |                67 | Clasificación final y cuatro capturas acumuladas.                                                |
| COPA 3          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA3 | B1:AJ63 |            22 |        2 |                67 | Clasificación final y tres capturas acumuladas.                                                  |
| COPA 2          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA2 | B1:AJ63 |            23 |        2 |                67 | Clasificación final y cuatro capturas acumuladas.                                                |
| COPA 1          | B2:T31  |           179 |       21 |                23 | Nombres, subtotales y escuderías.                                                                |
| Standings COPA1 | B1:AJ63 |            23 |        2 |                67 | Clasificación final y cuatro capturas acumuladas.                                                |

## Estructura y controles cruzados

En cada hoja `COPA n`, `C4:C30` contiene los 14 nombres en las filas pares. Las cinco columnas `E:I` tienen nombres de ronda en la fila 2 y 70 subtotales de piloto por copa. `J` tiene 14 sumas de piloto y `L` suma los siete bloques de escudería. `N:O` contiene combinaciones ancladas a logos flotantes. Se identificaron diez escuderías distintas en las ocho copas mediante esos logos. Los otros tres logos del catálogo corresponden a Silent Surge, Ancient Tide y Bitstream. Su presencia en el catálogo no acredita participación.

Las hojas `Standings COPAn` contienen puntos ordenados mediante `SORTBY` en `D3` y `G3`. Se compararon los valores almacenados de sus matrices con la suma independiente de cada fila `E:I` y de cada pareja de pilotos. Coinciden los 112 totales individuales y los 56 de constructores. Los ceros de relleno de las matrices se distinguen por los rangos de participantes en `COPA n`. `B:C` y `F` usan imágenes de escuderías y pilotos. Las capturas inferiores muestran clasificaciones intermedias de puntos. Los bloques `I:K` tienen iconos junto a «RONDA n P1» y `M:P` contiene «PODIOS 1-2». El sentido y alcance de esos bloques requiere confirmación. Los dibujos pueden desalinearse respecto de una clasificación calculada, sobre todo con puntos iguales.

El libro acredita ocho copas celebradas a través de los podios en `Historia`. No se encontró una copa posterior, fechas de inicio o cierre, un calendario de carreras por circuito ni órdenes completos de llegada. Los recuentos de 14 pilotos, siete equipos y cinco rondas describen el libro observado.

| Copa | Podio de pilotos en Historia                  | Podio de constructores en Historia              | Control de suma de puntos |
| ---: | --------------------------------------------- | ----------------------------------------------- | ------------------------: |
|    1 | Espio (365), Silver (349), Vector (310)       | Chaotix (675), Futtur (654), Huntersnatch (590) |                      4026 |
|    2 | Emerl (422), Vector (412), Dr. Robotnik (341) | Gyzoid (713), Chaotix (682), Xtreme Tech (593)  |                      4041 |
|    3 | Headdy (413), Maruyama (389), Blaze (350)     | Treasure (802), Xtreme Tech (597), Futtur (579) |                      3864 |
|    4 | Headdy (419), Bean (402), Bark (370)          | Hooligans (772), Treasure (676), Futtur (582)   |                      4017 |
|    5 | Bean (419), Bark (409), Silver (351)          | Hooligans (828), Futtur (634), Gyzoid (593)     |                      4041 |
|    6 | Bark (409), Bean (416), Headdy (407)          | Hooligans (874), Treasure (660), Babylon (529)  |                      4025 |
|    7 | Bean (386), Bark (358), Headdy (277)          | Hooligans (744), Treasure (490), Gyzoid (290)   |                      2531 |
|    8 | Maruyama (402), Emerl (321), Rouge (291)      | Gyzoid (612), Treasure (585), Xtreme Tech (451) |                      2513 |

`Historia!C5:H20` y `C28:H43` aportan los nombres, el orden y los puntos de los 48 puestos de podio. Se cotejaron con los nombres, logos y sumas de las copas. El dato de Bark es la única discrepancia observada en esa reconciliación. El total de control de las ocho copas es 29 058 puntos. Es una suma de control de los valores registrados, sin reconstrucción deportiva.

## Participaciones y rondas

| Escudería identificada por logo | Pilotos en las hojas de copa                   | Copas         |
| ------------------------------- | ---------------------------------------------- | ------------- |
| Akcell                          | Sonic, Shadow                                  | 1, 5, 7, 8    |
| Babylon                         | Jet, Mighty                                    | 1, 2, 6, 7, 8 |
| Chaotix                         | Espio, Vector                                  | 1–5, 8        |
| Futtur                          | Blaze, Silver                                  | 1–7           |
| Gyzoid                          | Emerl, Rouge                                   | 2–8           |
| Hi-Spec Robo                    | Metal Sonic, Mecha Sonic                       | 1, 2, 3, 6, 8 |
| Hooligans                       | Bark, Bean                                     | 4–7           |
| Huntersnatch                    | Knuckles, Fang                                 | 1–4, 7        |
| Treasure                        | Maruyama, Headdy                               | 3–8           |
| Xtreme Tech                     | Tails, Dr. Robotnik o Dr. Eggman según la hoja | 1–6, 8        |

Whisper, Surge, Tikal, Chaos Zero, Vectorman y Pulseman figuran en `ESCUDERÍAS!R43:R53` y carecen de filas en las ocho copas.

|  Copa | Rondas según las cabeceras E2:I2                                |
| ----: | --------------------------------------------------------------- |
| 1 y 7 | Ring Cup, Sneaker Cup, Spring Cup, Barrier Cup, Invincible Cup  |
|     2 | Emerald Cup, Extra Cup, SPB Cup, Rocket Cup, Aqua Cup           |
|     3 | Lightning Cup, Flame Cup, Super Cup, Egg Cup, Goggles Cup       |
|     4 | Timer Cup, Grow Cup, Chao Cup, Wing Cup, Mega Cup               |
|     5 | Phantom Cup, Flash Cup, Swap Cup, Shrink Cup, Bomb Cup          |
|     6 | Power Cup, Genesis Cup, Skate Cup, Recycle Cup A, Recycle Cup B |
|     8 | Emeral Cup, Extra Cup, S.P.B Cup, Rocket Cup, Aqua Cup          |

## Hallazgos de la auditoría inicial

| Evidencia                                                 | Hallazgo                                                                                                                                                                                                                                                                       | Tratamiento propuesto                                                                                                            |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `Historia!C15`, `COPA 6!E20:J20`, `Standings COPA6!D3`    | Bark figura con 409 en Historia y 458 en el total de la copa y en standings. Los subtotales suman 458 y 458 + 416 concilia con 874 de Hooligans.                                                                                                                               | Mantener ambas evidencias en el reporte y pedir confirmación del valor oficial en la migración.                                  |
| `ESCUDERÍAS!R13`, copas 1–2 y copas 3–6 y 8               | «Dr. Robotnik» y «Dr. Eggman» aparecen en la misma plaza de Xtreme Tech en distintas copas. Hay 21 nombres de participación literales; quedarían 20 identidades con el alias confirmado. `R3` además guarda un espacio final en «Espio ».                                      | Conservar escritura fuente. Confirmar la unificación de identidad. El espacio final puede limpiarse al comparar.                 |
| `COPA 2!E2,G2` y `COPA 8!E2,G2`                           | «Emerald Cup» y «Emeral Cup». «SPB Cup» y «S.P.B Cup».                                                                                                                                                                                                                         | Conservar los nombres de ronda como aparecen.                                                                                    |
| `COPA 1!J8,J16,J14,J28`                                   | Sonic y Blaze empatan con 305. Dr. Robotnik y Jet empatan con 266.                                                                                                                                                                                                             | Mantener los empates. El orden de exhibición no determina un criterio deportivo.                                                 |
| `Standings COPA1–8`, capturas inferiores                  | 30 capturas del mismo tipo con anclas y dimensiones variables. Copa 3 carece de la tercera captura, Copa 7 de la primera. Varias muestran posiciones a puntos iguales.                                                                                                         | Usarlas como cotejo visual de acumulados. Exigir evidencia de circuito, carrera y llegada para importar un resultado individual. |
| `Palmarés`, `D3:F42`, `J3:O42` y dibujos exteriores       | Ocho trofeos dentro de cada bloque titular concilian con los ocho campeones de cada categoría en Historia. Hay un trofeo adicional de cada tipo fuera de los bloques, anclados en Q7 y R7. De los 14 pictogramas de eliminación, 12 están en bloques de escudería y dos fuera. | Confirmar la función de los dibujos exteriores y el significado de los pictogramas de eliminación antes de importar.             |
| `Historia!J10:S11`                                        | Los recortes de sprites coinciden con Fang y Maruyama (City Scape), Knuckles (Speed Highway), Silver (Death Egg) y Bean (Las Vegas) en el catálogo. Faltan copa, fecha y carrera para estos iconos.                                                                            | Registrar galardones históricos sin carrera ni copa tras confirmar la lectura visual.                                            |
| `Historia!J2` y `assets/tracks/RR_CityEscape_PICTURE.png` | El nombre de circuito documentado es City Scape. El archivo local usa CityEscape.                                                                                                                                                                                              | Usar City Scape como etiqueta. Confirmar la equivalencia del nombre del recurso antes de normalizar alias.                       |

El workspace contiene 26 archivos de logos de escuderías, cuatro imágenes de circuito, dos imágenes de trofeo y la marca del juego. No se encontró `reference/sonic-riders-icons.webp`. `assets/drivers/` está vacío.

## Propuesta para la migración

1. Leer el archivo sin modificarlo y detectar el esquema de cada hoja. Guardar archivo, hoja, celda o id de dibujo y valor literal como procedencia.
2. Extraer participantes y subtotales de las 40 rondas desde `COPA n`. Resolver escuderías por recorte y ancla, y revisar los casos dudosos con el catálogo y los podios.
3. Conservar los standings oficiales en registros históricos. Reconciliar los 29 058 puntos y los podios con el reporte de simulación antes de escribir.
4. Incorporar los galardones con procedencia confirmada y mantener las fechas ausentes como nulas. Las clasificaciones históricas pueden existir con cero filas de resultados de carrera.
5. Generar un reporte por copa, tratar discrepancias con el usuario, respaldar SQLite y aplicar en una transacción con claves de origen reproducibles. Las entradas manuales requieren autorización explícita para su sustitución.

## Reconciliación aplicada

- Bark obtuvo 458 puntos en la Copa 6 según la confirmación del usuario, la hoja de la Copa y sus standings. `Historia!C15` conserva los 409 de origen en el Excel.
- Dr. Eggman se vincula a Dr. Robotnik con la grafía fuente preservada en la inscripción. Las cabeceras «Emeral Cup» y «S.P.B Cup» se presentan como Emerald Cup y SPB Cup. El manifiesto conserva las cabeceras originales.
- Los recortes de RONDA P1 identifican al ganador de cada carrera. Se cotejó el identificador multimedia y el rectángulo de recorte con las filas etiquetadas de ESCUDERÍAS. Se ordenaron los dibujos por columna y desplazamiento horizontal. En la Copa 2, la primera posición gráfica de las rondas 1 y 5 está vacía. La cuarta ronda de Copa 3 tiene cuatro dibujos distribuidos regularmente.
- Los logos de PODIOS 1-2 aportan cantidades de dobletes por Copa y escudería. Los pictogramas de eliminación se excluyeron según la aclaración del usuario.
- Los cinco galardones se atribuyen al piloto y al circuito confirmado. Cada galardón conserva su origen y deja la Copa y carrera sin identificar.

Se cotejaron 630 cantidades en las 30 capturas de standings acumulados disponibles, con OCR y revisión visual de las lecturas dudosas. Las cantidades coinciden con los acumulados de las hojas COPA. Faltan la tercera captura de la Copa 3 y la primera de la Copa 7. En la primera ronda de Copa 8, Xtreme Tech y Treasure aparecen con 117 puntos y conservan el empate en la aplicación.

El libro original se leyó sin guardarlo. [Recuentos, fuentes y verificación de la carga](import-report.md).
