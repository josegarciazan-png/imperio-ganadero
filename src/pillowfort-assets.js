/**
 * Adaptador visual aislado para los recursos GLB de Pillowfort.
 *
 * No modifica el guardado ni el inventario. Recibe animales ya existentes
 * y resuelve únicamente qué modelo visual debe representarlos.
 *
 * Requiere que el anfitrión cargue Three.js + GLTFLoader y proporcione
 * la carpeta /assets/pillowfort/models/ con los GLB originales.
 */
export const PILLOWFORT_MODEL_BASE = "/assets/pillowfort/models/";

export const CATTLE_MODEL_BY_BREED = Object.freeze({
  angus: "cattle_angus.glb",
  brahman: "cattle_brahman.glb",
  charolais: "cattle_charolais.glb",
  gyr: "cattle_gyr.glb",
  hereford: "cattle_hereford.glb",
  holstein: "cattle_holstein.glb",
  nelore: "cattle_nelore.glb",
  simmental: "cattle_simmental.glb"
});

export const RANCH_MODEL_FILES = Object.freeze({
  house: "casa_principal.glb",
  barn: "granero.glb",
  silo: "bodega_silo.glb",
  feeder: "comedero.glb",
  waterer: "bebedero.glb",
  handlingChute: "manga_manejo.glb",
  shade: "sombra_estructura.glb",
  mesquite: "mesquite_tree.glb",
  nopal: "nopal_cactus.glb",
  agave: "agave_plant.glb"
});

const normalizeBreed = value => String(value ?? "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z]/g, "");

export function getCattleModelUrl(animal) {
  const key = normalizeBreed(animal?.breed ?? animal?.raza ?? animal?.type);
  const file = CATTLE_MODEL_BY_BREED[key];
  return file ? new URL(file, new URL(PILLOWFORT_MODEL_BASE, window.location.origin)).href : null;
}

/**
 * Carga diferida y cacheada. loader es una instancia de THREE.GLTFLoader.
 * Retorna una instancia clonada para no compartir transformaciones entre
 * animales distintos. No crea ni altera registros del inventario.
 */
export function createPillowfortCattleFactory(loader) {
  if (!loader?.load) throw new TypeError("Se requiere una instancia válida de GLTFLoader.");
  const cache = new Map();

  function load(url) {
    if (!cache.has(url)) {
      cache.set(url, new Promise((resolve, reject) => {
        loader.load(url, gltf => resolve(gltf.scene), undefined, reject);
      }));
    }
    return cache.get(url);
  }

  return {
    async createForAnimal(animal) {
      const url = getCattleModelUrl(animal);
      if (!url) return null;
      const source = await load(url);
      const model = source.clone(true);
      model.userData = { ...model.userData, inventoryAnimalId: animal.id ?? animal.animalId ?? null };
      return model;
    },
    clearCache() { cache.clear(); }
  };
}
