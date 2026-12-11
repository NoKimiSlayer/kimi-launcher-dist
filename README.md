# kimi-launcher-dist

Catálogo del **[Kimi Launcher](https://github.com/NoKimiSlayer/KimiLauncher)**, publicado con GitHub
Pages en <https://nokimislayer.github.io/kimi-launcher-dist/>.

El launcher lee de aquí `distribution.json`, que dice:
- qué versión de Minecraft y de Fabric usar,
- qué mods descargar y desde dónde,
- a qué servidor conectar.

Solo se alojan aquí `distribution.json` y el jar del mod Chamosafío. Los demás mods (Fabric API,
Sodium, Veil, Vanilla Backport, Platform) se descargan desde Modrinth, su fuente oficial.

`distribution.json` se genera con [Nebula](https://github.com/dscalzi/Nebula); no se edita a mano.
La guía para actualizarlo está en el repositorio del mod Chamosafío, en `docs/launcher/`.
