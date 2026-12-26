import React from "react";
import { Snowflake } from "lucide-react";

interface BlockTileProps {
  color: string;
  className?: string;
  isGhost?: boolean;
  isFrozen?: boolean;
  frozenRemaining?: number;
  glow?: boolean;
  isExploding?: boolean;
}

interface ShadedColors {
  center: string;
  top: string;
  left: string;
  right: string;
  bottom: string;
}

// Block Blast! exact 3D color presets:
// Vibrant, naturally illuminated colors without artificial glow effects.
// Top facet: TOZ HALİ (Açık pastel / toz versiyonu, örn. toz pembe, toz kırmızı, toz mavi).
// Left facet: bright ambient light.
// Center square: vivid, bright, high-energy core color.
// Right facet: clean shadow.
// Bottom facet: deep base shadow.
const BLOCK_BLAST_PRESETS: Record<string, ShadedColors> = {
  // 1. Canlı Aydınlık Turuncu (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#ff8500": {
    center: "#ff8500",
    top: "#ffe8d4", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#ffaa47",
    right: "#df6500",
    bottom: "#b34700",
  },
  "#ff841f": {
    center: "#ff8500",
    top: "#ffe8d4",
    left: "#ffaa47",
    right: "#df6500",
    bottom: "#b34700",
  },
  "#ffa24c": {
    center: "#ff8500",
    top: "#ffe8d4",
    left: "#ffaa47",
    right: "#df6500",
    bottom: "#b34700",
  },
  "#ff7300": {
    center: "#ff8500",
    top: "#ffe8d4",
    left: "#ffaa47",
    right: "#df6500",
    bottom: "#b34700",
  },
  "#f57715": {
    center: "#ff8500",
    top: "#ffe8d4",
    left: "#ffaa47",
    right: "#df6500",
    bottom: "#b34700",
  },

  // 2. Canlı Aydınlık Pembe (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#ff4d88": {
    center: "#ff4d88",
    top: "#ffdee8", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#ff80ac",
    right: "#db2868",
    bottom: "#ad134c",
  },
  "#ff548d": {
    center: "#ff4d88",
    top: "#ffdee8",
    left: "#ff80ac",
    right: "#db2868",
    bottom: "#ad134c",
  },
  "#ff4d79": {
    center: "#ff4d88",
    top: "#ffdee8",
    left: "#ff80ac",
    right: "#db2868",
    bottom: "#ad134c",
  },
  "#ec4899": {
    center: "#ff4d88",
    top: "#ffdee8",
    left: "#ff80ac",
    right: "#db2868",
    bottom: "#ad134c",
  },

  // 3. Ten Rengi / Somon Açık Pembe (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#e8788e": {
    center: "#e8788e",
    top: "#fde5ea", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#f19aab",
    right: "#ca586e",
    bottom: "#9e384c",
  },
  "#ff8eaf": {
    center: "#e8788e",
    top: "#fde5ea",
    left: "#f19aab",
    right: "#ca586e",
    bottom: "#9e384c",
  },
  "#ffaec9": {
    center: "#e8788e",
    top: "#fde5ea",
    left: "#f19aab",
    right: "#ca586e",
    bottom: "#9e384c",
  },

  // 4. İstenen Kırmızı Blok (#D13A40) (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#d13a40": {
    center: "#d13a40",
    top: "#ffdfe2", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#D13A40": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#C92E35": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#c92e35": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#bd232b": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#ba2026": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#cc1822": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#d61a22": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#e62020": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#ef233c": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#e52521": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#dc2626": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },

  // 5. Canlı Aydınlık Mavi / Kobalt (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#2f7eff": {
    center: "#2f7eff",
    top: "#dcebff", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },
  "#3b82f6": {
    center: "#2f7eff",
    top: "#dcebff",
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },
  "#3b66cf": {
    center: "#2f7eff",
    top: "#dcebff",
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },
  "#4f78d8": {
    center: "#2f7eff",
    top: "#dcebff",
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },
  "#2667ff": {
    center: "#2f7eff",
    top: "#dcebff",
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },
  "#2f6af5": {
    center: "#2f7eff",
    top: "#dcebff",
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },
  "#4f46e5": {
    center: "#2f7eff",
    top: "#dcebff",
    left: "#6ba5ff",
    right: "#1d5ad8",
    bottom: "#103b9e",
  },

  // 6. Canlı Aydınlık Turkuaz (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#00c5d6": {
    center: "#00c5d6",
    top: "#d6fafc", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },
  "#00d2ff": {
    center: "#00c5d6",
    top: "#d6fafc",
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },
  "#00c2cb": {
    center: "#00c5d6",
    top: "#d6fafc",
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },
  "#00b8e6": {
    center: "#00c5d6",
    top: "#d6fafc",
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },
  "#06b6d4": {
    center: "#00c5d6",
    top: "#d6fafc",
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },
  "#00b4d8": {
    center: "#00c5d6",
    top: "#d6fafc",
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },
  "#00e5ff": {
    center: "#00c5d6",
    top: "#d6fafc",
    left: "#3ae0e8",
    right: "#009ea8",
    bottom: "#00737a",
  },

  // 7. Canlı Aydınlık Mor (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#a855f7": {
    center: "#a855f7",
    top: "#f3e8ff", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },
  "#9c4eed": {
    center: "#a855f7",
    top: "#f3e8ff",
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },
  "#b574ff": {
    center: "#a855f7",
    top: "#f3e8ff",
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },
  "#8b4afc": {
    center: "#a855f7",
    top: "#f3e8ff",
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },
  "#7654c6": {
    center: "#a855f7",
    top: "#f3e8ff",
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },
  "#855bcf": {
    center: "#a855f7",
    top: "#f3e8ff",
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },
  "#9333ea": {
    center: "#a855f7",
    top: "#f3e8ff",
    left: "#c084fc",
    right: "#7e22ce",
    bottom: "#581c87",
  },

  // 8. Canlı Aydınlık Yeşil (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#22c55e": {
    center: "#22c55e",
    top: "#d9fae4", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#4ade80",
    right: "#16a34a",
    bottom: "#14532d",
  },
  "#26c25e": {
    center: "#22c55e",
    top: "#d9fae4",
    left: "#4ade80",
    right: "#16a34a",
    bottom: "#14532d",
  },
  "#46d97a": {
    center: "#22c55e",
    top: "#d9fae4",
    left: "#4ade80",
    right: "#16a34a",
    bottom: "#14532d",
  },
  "#16c653": {
    center: "#22c55e",
    top: "#d9fae4",
    left: "#4ade80",
    right: "#16a34a",
    bottom: "#14532d",
  },
  "#10b981": {
    center: "#22c55e",
    top: "#d9fae4",
    left: "#4ade80",
    right: "#16a34a",
    bottom: "#14532d",
  },

  // 9. Canlı Aydınlık Sarı (Üst yamuk sol yamuğa göre çok daha beyaz)
  "#ffc700": {
    center: "#ffc700",
    top: "#fff7d4", // Sol yamuğa göre belirgin şekilde daha beyaz
    left: "#ffd53d",
    right: "#d99b00",
    bottom: "#996d00",
  },
  "#ffc719": {
    center: "#ffc700",
    top: "#fff7d4",
    left: "#ffd53d",
    right: "#d99b00",
    bottom: "#996d00",
  },
  "#ffd747": {
    center: "#ffc700",
    top: "#fff7d4",
    left: "#ffd53d",
    right: "#d99b00",
    bottom: "#996d00",
  },
  "#ffb200": {
    center: "#ffc700",
    top: "#fff7d4",
    left: "#ffd53d",
    right: "#d99b00",
    bottom: "#996d00",
  },
  "#f5a623": {
    center: "#ffc700",
    top: "#fff7d4",
    left: "#ffd53d",
    right: "#d99b00",
    bottom: "#996d00",
  },
  "#f59e0b": {
    center: "#ffc700",
    top: "#fff7d4",
    left: "#ffd53d",
    right: "#d99b00",
    bottom: "#996d00",
  },

  // Fallback legacy mappings to the palette colors
  "#f52b41": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
  "#ef4444": {
    center: "#d13a40",
    top: "#ffdfe2",
    left: "#ea5359",
    right: "#9f2c31",
    bottom: "#711f23",
  },
};

function shadeColor(color: string, percent: number): string {
  let num = parseInt(color.replace("#", ""), 16);
  if (isNaN(num)) return color;
  let r = (num >> 16) + Math.round(255 * percent);
  let g = ((num >> 8) & 0x00ff) + Math.round(255 * percent);
  let b = (num & 0x0000ff) + Math.round(255 * percent);

  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function makeDustColor(color: string): string {
  const num = parseInt(color.replace("#", ""), 16);
  if (isNaN(num)) return "#ffdfe2";
  const r = (num >> 16);
  const g = ((num >> 8) & 0x00ff);
  const b = (num & 0x0000ff);

  // Blend 78% white + 22% base color: Sol kenardaki şekle göre belirgin şekilde çok daha beyaz
  const dr = Math.min(255, Math.round(255 * 0.78 + r * 0.22));
  const dg = Math.min(255, Math.round(255 * 0.78 + g * 0.22));
  const db = Math.min(255, Math.round(255 * 0.78 + b * 0.22));

  return `#${((1 << 24) + (dr << 16) + (dg << 8) + db).toString(16).slice(1)}`;
}

function resolveFacetColors(color: string, isFrozen: boolean): ShadedColors {
  if (isFrozen) {
    return {
      center: "#2f7eff",
      top: "#dbebff", // Toz buz mavisi
      left: "#6ba5ff",
      right: "#1d5ad8",
      bottom: "#103b9e",
    };
  }

  const normalized = color.toLowerCase();
  if (BLOCK_BLAST_PRESETS[normalized]) {
    return BLOCK_BLAST_PRESETS[normalized];
  }

  return {
    center: color,
    top: makeDustColor(color), // Her bloğun kendi renginin toz hali
    left: shadeColor(color, 0.20),
    right: shadeColor(color, -0.22),
    bottom: shadeColor(color, -0.38),
  };
}

export default function BlockTile({
  color,
  className = "",
  isGhost = false,
  isFrozen = false,
  frozenRemaining = 0,
  glow = false,
}: BlockTileProps) {
  const shades = resolveFacetColors(color, isFrozen);
  const reactId = React.useId ? React.useId().replace(/:/g, "_") : "tile";

  return (
    <div
      style={{
        opacity: isGhost ? 0.45 : 1,
        boxShadow: (glow && !isGhost)
          ? `0 0 10px ${shades.center}d8, 0 0 20px ${shades.center}75`
          : "none",
      }}
      className={`relative w-full h-full aspect-square rounded-none overflow-hidden select-none will-change-transform ${className}`}
    >
      {/* 3D Block Blast Beveled Tile - Prominent 3D Chamfered Geometry (Tam Kare) */}
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full aspect-square block pointer-events-none"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Tile outer sharp square clip */}
          <clipPath id={`clip-${reactId}`}>
            <rect width="100" height="100" rx="0" ry="0" />
          </clipPath>
        </defs>

        <g clipPath={`url(#clip-${reactId})`}>
          {/* Base block color */}
          <rect width="100" height="100" fill={shades.center} />

          {/* 3D Top Bevel (Yamuk şekli: ortadaki kareden daha karanlık, sağ yamuktan daha aydınlık) */}
          <polygon
            points="0,0 100,0 86,14 14,14"
            fill={shades.top}
          />

          {/* 3D Left Bevel (Yamuk şekli: ortadaki kareden daha karanlık, sağ yamuktan daha aydınlık) */}
          <polygon
            points="0,0 14,14 14,86 0,100"
            fill={shades.left}
          />

          {/* 3D Right Bevel (Deeper right side facet) */}
          <polygon
            points="100,0 100,100 86,86 86,14"
            fill={shades.right}
          />

          {/* 3D Bottom Bevel (Deep base facet) */}
          <polygon
            points="0,100 100,100 86,86 14,86"
            fill={shades.bottom}
          />

          {/* 3D Raised Center Square Face (Beyaz noktasız, temiz ve net merkez kare) */}
          <rect
            x="14"
            y="14"
            width="72"
            height="72"
            rx="0"
            ry="0"
            fill={shades.center}
          />

          {/* Bevel Corner Seams (Doğal gölge hatları, sıfır beyaz parlama) */}
          {/* Top-Left diagonal bevel seam */}
          <line x1="0" y1="0" x2="14" y2="14" stroke="black" strokeOpacity="0.18" strokeWidth="1.2" />
          {/* Top-Right diagonal bevel crease */}
          <line x1="100" y1="0" x2="86" y2="14" stroke="black" strokeOpacity="0.22" strokeWidth="1.2" />
          {/* Bottom-Right diagonal deep shadow seam */}
          <line x1="100" y1="100" x2="86" y2="86" stroke="black" strokeOpacity="0.35" strokeWidth="1.4" />
          {/* Bottom-Left diagonal bevel crease */}
          <line x1="0" y1="100" x2="14" y2="86" stroke="black" strokeOpacity="0.22" strokeWidth="1.2" />

          {/* 3D Center Square Bottom-Right Shadow Ridge */}
          <polyline
            points="14,86 86,86 86,14"
            fill="none"
            stroke="black"
            strokeWidth="1.2"
            strokeOpacity="0.25"
          />
        </g>
      </svg>

      {/* Frozen mode snowflake icon overlay */}
      {isFrozen && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Snowflake
            className="w-5 h-5 sm:w-6 sm:h-6 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] animate-pulse"
            strokeWidth={2.4}
          />
          {frozenRemaining > 1 && (
            <span className="absolute bottom-0.5 right-0.5 text-[8px] sm:text-[9px] font-black font-mono rounded-full w-3.5 h-3.5 flex items-center justify-center shadow-sm border bg-white/95 text-blue-950 border-blue-300">
              {frozenRemaining}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
