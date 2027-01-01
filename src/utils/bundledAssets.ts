// Tema ve maskot görsellerini güvenilir şekilde çözer.
// Açılış animasyonu blokları ve maskot sprite'ları statik ES import ile pakete gömülür;
// böylece PC, itch.io, APK ve yedek modda kırık görsel veya yedek küp sorunu asla oluşmaz.

import { resolveAssetUrl } from "./assetUrl";

import splashTileBlue from "../assets/gece_mavisi_tiles/tile_blue.png";
import splashTileCyan from "../assets/gece_mavisi_tiles/tile_cyan.png";
import splashTileGreen from "../assets/gece_mavisi_tiles/tile_green.png";
import splashTilePurple from "../assets/gece_mavisi_tiles/tile_purple.png";
import splashTileRed from "../assets/gece_mavisi_tiles/tile_red.png";
import splashTileYellow from "../assets/gece_mavisi_tiles/tile_yellow.png";

import mascotBlockPush from "../assets/mascots/block_push.png";
import mascotBlockSplat from "../assets/mascots/block_splat.png";
import mascotBlockFlipwave from "../assets/mascots/block_flipwave.png";
import mascotBlockHeadrub from "../assets/mascots/block_headrub.png";
import mascotBlockHug from "../assets/mascots/block_hug.png";
import mascotBlockCheer from "../assets/mascots/block_cheer.png";

import mascotBlastLift from "../assets/mascots/blast_lift.png";
import mascotBlastThrow from "../assets/mascots/blast_throw.png";
import mascotBlastStand from "../assets/mascots/blast_stand_idle.png";
import mascotBlastHug from "../assets/mascots/blast_hug.png";
import mascotBlastCheer from "../assets/mascots/blast_cheer.png";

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

export const OPENING_SPLASH_TILE_ASSETS: Record<Exclude<TileColorKey, "orange">, string> = {
  blue: splashTileBlue,
  cyan: splashTileCyan,
  green: splashTileGreen,
  purple: splashTilePurple,
  red: splashTileRed,
  yellow: splashTileYellow,
};

export const SUNSET_TILE_ASSETS: Record<TileColorKey, TilePair> = makeTileSet("wood_tiles_sunset");

export const BLUE_TILE_ASSETS: Record<TileColorKey, TilePair> = {
  blue: {
    normal: splashTileBlue,
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_blue_stacked.png"),
  },
  cyan: {
    normal: splashTileCyan,
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_cyan_stacked.png"),
  },
  green: {
    normal: splashTileGreen,
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_green_stacked.png"),
  },
  orange: {
    normal: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_orange.png"),
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_orange_stacked.png"),
  },
  purple: {
    normal: splashTilePurple,
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_purple_stacked.png"),
  },
  red: {
    normal: splashTileRed,
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_red_stacked.png"),
  },
  yellow: {
    normal: splashTileYellow,
    stacked: resolveAssetUrl("/assets/gece_mavisi_tiles/tile_yellow_stacked.png"),
  },
};

export const MASCOT_BLOCK_SPRITES = {
  push: mascotBlockPush,
  splat: mascotBlockSplat,
  flipwave: mascotBlockFlipwave,
  headrub: mascotBlockHeadrub,
  hug: mascotBlockHug,
  cheer: mascotBlockCheer,
} as const;

export const MASCOT_BLAST_SPRITES = {
  lift: mascotBlastLift,
  throw: mascotBlastThrow,
  stand: mascotBlastStand,
  hug: mascotBlastHug,
  cheer: mascotBlastCheer,
} as const;
