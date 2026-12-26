// itch.io, WebView ve uygulama mağazası paketlerinde %100 sıfır-404 garantisi için
// Vite modül grafiğine doğrudan gömülen tema ve maskot görselleri.

import sunsetBlue from "../assets/wood_tiles_sunset/tile_blue.png";
import sunsetBlueStacked from "../assets/wood_tiles_sunset/tile_blue_stacked.png";
import sunsetCyan from "../assets/wood_tiles_sunset/tile_cyan.png";
import sunsetCyanStacked from "../assets/wood_tiles_sunset/tile_cyan_stacked.png";
import sunsetGreen from "../assets/wood_tiles_sunset/tile_green.png";
import sunsetGreenStacked from "../assets/wood_tiles_sunset/tile_green_stacked.png";
import sunsetOrange from "../assets/wood_tiles_sunset/tile_orange.png";
import sunsetOrangeStacked from "../assets/wood_tiles_sunset/tile_orange_stacked.png";
import sunsetPurple from "../assets/wood_tiles_sunset/tile_purple.png";
import sunsetPurpleStacked from "../assets/wood_tiles_sunset/tile_purple_stacked.png";
import sunsetRed from "../assets/wood_tiles_sunset/tile_red.png";
import sunsetRedStacked from "../assets/wood_tiles_sunset/tile_red_stacked.png";
import sunsetYellow from "../assets/wood_tiles_sunset/tile_yellow.png";
import sunsetYellowStacked from "../assets/wood_tiles_sunset/tile_yellow_stacked.png";

import blueTileBlue from "../assets/gece_mavisi_tiles/tile_blue.png";
import blueTileBlueStacked from "../assets/gece_mavisi_tiles/tile_blue_stacked.png";
import blueTileCyan from "../assets/gece_mavisi_tiles/tile_cyan.png";
import blueTileCyanStacked from "../assets/gece_mavisi_tiles/tile_cyan_stacked.png";
import blueTileGreen from "../assets/gece_mavisi_tiles/tile_green.png";
import blueTileGreenStacked from "../assets/gece_mavisi_tiles/tile_green_stacked.png";
import blueTileOrange from "../assets/gece_mavisi_tiles/tile_orange.png";
import blueTileOrangeStacked from "../assets/gece_mavisi_tiles/tile_orange_stacked.png";
import blueTilePurple from "../assets/gece_mavisi_tiles/tile_purple.png";
import blueTilePurpleStacked from "../assets/gece_mavisi_tiles/tile_purple_stacked.png";
import blueTileRed from "../assets/gece_mavisi_tiles/tile_red.png";
import blueTileRedStacked from "../assets/gece_mavisi_tiles/tile_red_stacked.png";
import blueTileYellow from "../assets/gece_mavisi_tiles/tile_yellow.png";
import blueTileYellowStacked from "../assets/gece_mavisi_tiles/tile_yellow_stacked.png";

import blockPush from "../assets/mascots/block_push.png";
import blockSplat from "../assets/mascots/block_splat.png";
import blockFlipwave from "../assets/mascots/block_flipwave.png";
import blockHeadrub from "../assets/mascots/block_headrub.png";
import blockHug from "../assets/mascots/block_hug.png";
import blockCheer from "../assets/mascots/block_cheer.png";

import blastLift from "../assets/mascots/blast_lift.png";
import blastThrow from "../assets/mascots/blast_throw.png";
import blastStandIdle from "../assets/mascots/blast_stand_idle.png";
import blastHug from "../assets/mascots/blast_hug.png";
import blastCheer from "../assets/mascots/blast_cheer.png";

export type TileColorKey = "blue" | "cyan" | "green" | "orange" | "purple" | "red" | "yellow";

export interface TilePair {
  normal: string;
  stacked: string;
}

export const SUNSET_TILE_ASSETS: Record<TileColorKey, TilePair> = {
  blue: { normal: sunsetBlue, stacked: sunsetBlueStacked },
  cyan: { normal: sunsetCyan, stacked: sunsetCyanStacked },
  green: { normal: sunsetGreen, stacked: sunsetGreenStacked },
  orange: { normal: sunsetOrange, stacked: sunsetOrangeStacked },
  purple: { normal: sunsetPurple, stacked: sunsetPurpleStacked },
  red: { normal: sunsetRed, stacked: sunsetRedStacked },
  yellow: { normal: sunsetYellow, stacked: sunsetYellowStacked },
};

export const BLUE_TILE_ASSETS: Record<TileColorKey, TilePair> = {
  blue: { normal: blueTileBlue, stacked: blueTileBlueStacked },
  cyan: { normal: blueTileCyan, stacked: blueTileCyanStacked },
  green: { normal: blueTileGreen, stacked: blueTileGreenStacked },
  orange: { normal: blueTileOrange, stacked: blueTileOrangeStacked },
  purple: { normal: blueTilePurple, stacked: blueTilePurpleStacked },
  red: { normal: blueTileRed, stacked: blueTileRedStacked },
  yellow: { normal: blueTileYellow, stacked: blueTileYellowStacked },
};

export const MASCOT_BLOCK_SPRITES = {
  push: blockPush,
  splat: blockSplat,
  flipwave: blockFlipwave,
  headrub: blockHeadrub,
  hug: blockHug,
  cheer: blockCheer,
} as const;

export const MASCOT_BLAST_SPRITES = {
  lift: blastLift,
  throw: blastThrow,
  stand: blastStandIdle,
  hug: blastHug,
  cheer: blastCheer,
} as const;
