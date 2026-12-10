# Catálogo de Cups y circuitos

El calendario usa las 30 Cups de la rotación del campeonato. Incluye las 28 Cups principales y Recycle Cup A y B. El manifiesto reproduce los 149 circuitos de modalidad Race en su orden original y guarda el Map ID, el nombre de referencia y la posición consecutiva de cada carrera. El seed se puede ejecutar sin Internet. [Manifiesto versionado](../server/prisma/game-cups-manifest.json).

## Fuentes y versión

- Los mapas se extrajeron de las tablas de SRB2 Wiki, revisión 118015 del 18 de junio de 2026. La consulta directa del dominio principal falló. Se usó su espejo y se verificó la página equivalente bajo `www`. [SRB2 Wiki](https://mail.wiki.srb2.org/wiki/Dr._Robotnik%27s_Ring_Racers/Levels) · [SRB2 Wiki, dominio www](https://www.wiki.srb2.org/wiki/Dr._Robotnik%27s_Ring_Racers/Levels).
- El catálogo corresponde al juego en su versión estable 2.4. Se verificó en la documentación de SRB2 Wiki y en el lanzamiento publicado por Kart Krew Dev. [Ficha del juego](https://www.wiki.srb2.org/wiki/Dr._Robotnik%27s_Ring_Racers) · [Lanzamiento 2.4](https://www.kartkrew.org/news/2025-11-02_dr-robotniks-ring-racers-version-24.html).
- La fuente complementaria de Miraheze no respondió durante la verificación. Los recuentos y las posiciones provienen de las tablas completas de SRB2 Wiki. [Maps](https://ringracers.miraheze.org/wiki/Maps).

Los 149 Map ID son distintos. Egg Cup tiene cuatro carreras y las otras 29 Cups tienen cinco. Se excluyeron las 60 arenas Battle Prison Break intercaladas en las 30 Cups, además de Lost & Found y las secciones de Battle, Prison Break, Sealed Stars, tutoriales, jefes, Test Track, Test Run y mapas ajenos a la rotación.

## Rotación y headers

| Grupo | Ronda | Cup            | Carreras | Archivo                    |
| ----: | ----: | -------------- | -------: | -------------------------- |
|     1 |     1 | Ring Cup       |        5 | `RingCup_Header.png`       |
|     1 |     2 | Sneaker Cup    |        5 | `SneakerCup_Header.png`    |
|     1 |     3 | Spring Cup     |        5 | `SpringCup_Header.png`     |
|     1 |     4 | Barrier Cup    |        5 | `BarrierCup_Header.png`    |
|     1 |     5 | Invincible Cup |        5 | `InvincibleCup_Header.png` |
|     2 |     1 | Emerald Cup    |        5 | `EmeraldCup_Header.png`    |
|     2 |     2 | Extra Cup      |        5 | `ExtraCup_Header.png`      |
|     2 |     3 | SPB Cup        |        5 | `SPBCup_Header.png`        |
|     2 |     4 | Rocket Cup     |        5 | `RocketCup_Header.png`     |
|     2 |     5 | Aqua Cup       |        5 | `AquaCup_Header.png`       |
|     3 |     1 | Lightning Cup  |        5 | `LightningCup_Header.png`  |
|     3 |     2 | Flame Cup      |        5 | `FlameCup_Header.png`      |
|     3 |     3 | Super Cup      |        5 | `SuperCup_Header.png`      |
|     3 |     4 | Egg Cup        |        4 | `EggCup_Header.png`        |
|     3 |     5 | Goggles Cup    |        5 | `GogglesCup_Header.png`    |
|     4 |     1 | Timer Cup      |        5 | `TimerCup_Header.png`      |
|     4 |     2 | Grow Cup       |        5 | `GrowCup_Header.png`       |
|     4 |     3 | Chao Cup       |        5 | `ChaoCup_Header.png`       |
|     4 |     4 | Wing Cup       |        5 | `WingCup_Header.png`       |
|     4 |     5 | Mega Cup       |        5 | `MegaCup_Header.png`       |
|     5 |     1 | Phantom Cup    |        5 | `PhantomCup_Header.png`    |
|     5 |     2 | Flash Cup      |        5 | `FlashCup_Header.png`      |
|     5 |     3 | Swap Cup       |        5 | `SwapCup_Header.png`       |
|     5 |     4 | Shrink Cup     |        5 | `ShrinkCup_Header.png`     |
|     5 |     5 | Bomb Cup       |        5 | `BombCup_Header.png`       |
|     6 |     1 | Power Cup      |        5 | `PowerCup_Header.png`      |
|     6 |     2 | Genesis Cup    |        5 | `GenesisCup_Header.png`    |
|     6 |     3 | Skate Cup      |        5 | `SkateCup_Header.png`      |
|     6 |     4 | Recycle Cup A  |        5 | `RecycleACup_Header.png`   |
|     6 |     5 | Recycle Cup B  |        5 | `RecycleBCup_Header.png`   |

En `assets/cups/headers/` hay 31 PNG originales. El manifiesto asocia los 30 del calendario con sus claves estables y conserva `Lost&Found_Header.png` como recurso disponible. El portal mantiene las proporciones del PNG y ofrece un nombre textual si falta el recurso.

## Circuitos emblemáticos

| Map ID            | Nombre de la fuente | Nombre en el portal | Cup        | Carrera |
| ----------------- | ------------------- | ------------------- | ---------- | ------: |
| `RR_CityEscape`   | City Escape         | City Scape          | Rocket Cup |       5 |
| `RR_SpeedHighway` | Speed Highway       | Speed Highway       | Flame Cup  |       5 |
| `RR_DeathEgg`     | Death Egg Zone      | Death Egg           | Egg Cup    |       4 |
| `RR_LasVegas`     | Las Vegas           | Las Vegas           | Power Cup  |       5 |

S.P.B. Cup se muestra como SPB Cup. Los cuatro circuitos emblemáticos conservan sus filas originales y los galardones que las referencian. La imagen de cada uno se sirve desde `assets/tracks/`. Los demás circuitos tienen nombre y Map ID verificados; el repositorio no incluye imágenes locales para ellos. Death Egg’s Eye corresponde a una arena excluida.

## Aplicación a SQLite

`npm run db:setup` añade `GameCupTrack`, `GameCup.headerPath`, `GameCup.catalogKey` y `Track.mapId`, y carga el manifiesto con el seed. Cada relación entre Cup y circuito tiene una posición única. Las asociaciones existentes conservan sus identificadores, imágenes panorámicas y referencias.

El servidor materializa las carreras de las cinco Cups al guardar. Una Copa en curso o finalizada conserva el calendario que tenía al iniciarse. Las Copas pendientes con cinco Cups válidas y cero carreras se completan al inicializar la base, con respaldo previo. Si ya hay carreras incompatibles, Administración ofrece **Regenerar calendario** con confirmación y respaldo. La reparación conserva el ID, número, nombre e inscripciones de la edición.

En el archivo histórico se muestran los headers asociados al catálogo de Cups. Las carreras y los resultados archivados mantienen la evidencia del Excel.

[Verificación del calendario](validation/calendar.md).
