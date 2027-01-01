// public/assets/ altındaki tema ve maskot görsellerini göreli URL ile çözer.
// Geliştirme modunda 39 gereksiz ?import modül isteğini ortadan kaldırır;
// Vite build çıktısında public/assets/ doğrudan dist/assets/ içine kopyalanır.

import { resolveAssetUrl } from "./assetUrl";

export type TileColorKey = "blue" | "cyan" | "green" | "orange" | "purple" | "red" | "yellow";

export interface TilePair {
  normal: string;
  stacked: string;
}

const makeTileSet = (folder: string): Record<TileColorKey, TilePair> => ({
  blue: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_blue.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_blue_stacked.png`),
  },
  cyan: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_cyan.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_cyan_stacked.png`),
  },
  green: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_green.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_green_stacked.png`),
  },
  orange: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_orange.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_orange_stacked.png`),
  },
  purple: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_purple.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_purple_stacked.png`),
  },
  red: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_red.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_red_stacked.png`),
  },
  yellow: {
    normal: resolveAssetUrl(`/assets/${folder}/tile_yellow.png`),
    stacked: resolveAssetUrl(`/assets/${folder}/tile_yellow_stacked.png`),
  },
});

export const SUNSET_TILE_ASSETS: Record<TileColorKey, TilePair> = makeTileSet("wood_tiles_sunset");

export const BLUE_TILE_ASSETS: Record<TileColorKey, TilePair> = makeTileSet("gece_mavisi_tiles");

export const MASCOT_BLOCK_SPRITES = {
  push: resolveAssetUrl("/assets/mascots/block_push.png"),
  splat: resolveAssetUrl("/assets/mascots/block_splat.png"),
  flipwave: resolveAssetUrl("/assets/mascots/block_flipwave.png"),
  headrub: resolveAssetUrl("/assets/mascots/block_headrub.png"),
  hug: resolveAssetUrl("/assets/mascots/block_hug.png"),
  cheer: resolveAssetUrl("/assets/mascots/block_cheer.png"),
} as const;

export const MASCOT_BLAST_SPRITES = {
  lift: resolveAssetUrl("/assets/mascots/blast_lift.png"),
  throw: resolveAssetUrl("/assets/mascots/blast_throw.png"),
  stand: resolveAssetUrl("/assets/mascots/blast_stand_idle.png"),
  hug: resolveAssetUrl("/assets/mascots/blast_hug.png"),
  cheer: resolveAssetUrl("/assets/mascots/blast_cheer.png"),
} as const;
