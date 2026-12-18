# Integración aislada de Pillowfort — Imperio Ganadero

Esta rama prepara la integración visual sin modificar la versión principal ni los datos guardados.

## Estado de recepción
- ZIP recibido: `imperio-ganadero-e2637d1b-4f64-4a58-a7e2-c46877c21472.zip`
- Proyecto fuente: Three.js 0.186.1 con módulos TypeScript.
- Sistemas identificados: terreno, mundo del rancho, ganado, jugador/cámara, UI, audio y calentamiento de shaders.
- Modelos GLB identificados: 8 razas bovinas y 10 elementos de infraestructura/vegetación.
- Texturas identificadas: pastura, camino, adobe, metal, piedra, tejas, mezquite y madera, con mapas normales.

## Estrategia segura
1. Mantener esta rama separada de `main`.
2. Mantener el juego actual y su guardado intactos.
3. Incorporar los modelos como recursos visuales, no como una segunda economía o inventario.
4. Crear un adaptador entre los IDs de animales existentes y los modelos GLB por raza.
5. Conservar los controles, interacciones y persistencia actuales.
6. Validar carga de modelos, rendimiento, móvil/escritorio y compatibilidad antes de solicitar cualquier publicación.

## Inventario del paquete
### Ganado
- `assets/models/cattle_angus.glb`
- `assets/models/cattle_brahman.glb`
- `assets/models/cattle_charolais.glb`
- `assets/models/cattle_gyr.glb`
- `assets/models/cattle_hereford.glb`
- `assets/models/cattle_holstein.glb`
- `assets/models/cattle_nelore.glb`
- `assets/models/cattle_simmental.glb`

### Instalaciones y entorno
- `casa_principal.glb`, `granero.glb`, `bodega_silo.glb`
- `comedero.glb`, `bebedero.glb`, `manga_manejo.glb`, `sombra_estructura.glb`
- `mesquite_tree.glb`, `nopal_cactus.glb`, `agave_plant.glb`

### Texturas
Incluye mapas de color y mapas normales para pastura, caminos, mezquite, adobe, piedra, metal corrugado, tejas y madera.

## Bloqueo antes de la integración ejecutable
Los archivos GLB y texturas son binarios. Aunque el ZIP está recibido y revisado, deben quedar versionados en esta rama y servirse desde una ruta estable antes de activar el cargador en el juego. No se debe publicar una interfaz que intente cargar rutas todavía vacías.

## Animación
Los modelos GLB revisados inicialmente no anuncian clips de animación en sus metadatos. El movimiento deberá conservarse mediante el sistema actual de animación procedural o un rig/animaciones adicionales; no asumir que los GLB ya incluyen ciclos de caminar/pastorear.
