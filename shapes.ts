import { BlockShape } from "../types";

// Helper to generate a random ID
const generateId = () => Math.random().toString(36).substring(2, 9);

export const SHAPE_FAMILIES = [
  {
    name: "Dot",
    variants: [
      {
        matrix: [[1]],
        color: "#46d97a", // Açık Yeşil
      }
    ]
  },
  {
    name: "Domino",
    variants: [
      {
        matrix: [[1, 1]],
        color: "#ffd747", // Açık Sarı
      },
      {
        matrix: [
          [1],
          [1]
        ],
        color: "#ffd747", // Açık Sarı
      }
    ]
  },
  {
    name: "Line3",
    variants: [
      {
        matrix: [[1, 1, 1]],
        color: "#00c5d6", // Canlı Aydınlık Turkuaz
      },
      {
        matrix: [
          [1],
          [1],
          [1]
        ],
        color: "#00c5d6", // Canlı Aydınlık Turkuaz
      }
    ]
  },
  {
    name: "Bar4",
    variants: [
      {
        matrix: [[1, 1, 1, 1]],
        color: "#b574ff", // Açık Mor
      },
      {
        matrix: [
          [1],
          [1],
          [1],
          [1]
        ],
        color: "#b574ff", // Açık Mor
      }
    ]
  },
  {
    name: "Square",
    variants: [
      {
        matrix: [
          [1, 1],
          [1, 1]
        ],
        color: "#ffa24c", // Açık Turuncu
      }
    ]
  },
  {
    name: "SmallL",
    variants: [
      {
        matrix: [
          [1, 0],
          [1, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [0, 1],
          [1, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 1],
          [1, 0]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 1],
          [0, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      }
    ]
  },
  {
    name: "MediumL",
    variants: [
      // Standard L-shape 4 cells
      {
        matrix: [
          [1, 0],
          [1, 0],
          [1, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 1, 1],
          [1, 0, 0]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 1],
          [0, 1],
          [0, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [0, 0, 1],
          [1, 1, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      // Standard J-shape (Mirror L) 4 cells
      {
        matrix: [
          [0, 1],
          [0, 1],
          [1, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 0, 0],
          [1, 1, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 1],
          [1, 0],
          [1, 0]
        ],
        color: "#ff8eaf", // Açık Pembe
      },
      {
        matrix: [
          [1, 1, 1],
          [0, 0, 1]
        ],
        color: "#ff8eaf", // Açık Pembe
      }
    ]
  },
  {
    name: "T_Shape",
    variants: [
      {
        matrix: [
          [1, 1, 1],
          [0, 1, 0]
        ],
        color: "#b574ff", // Açık Mor
      },
      {
        matrix: [
          [0, 1, 0],
          [1, 1, 1]
        ],
        color: "#b574ff", // Açık Mor
      },
      {
        matrix: [
          [1, 0],
          [1, 1],
          [1, 0]
        ],
        color: "#b574ff", // Açık Mor
      },
      {
        matrix: [
          [0, 1],
          [1, 1],
          [0, 1]
        ],
        color: "#b574ff", // Açık Mor
      }
    ]
  },
  {
    name: "Z_Shape",
    variants: [
      {
        matrix: [
          [1, 1, 0],
          [0, 1, 1]
        ],
        color: "#4f78d8", // Açık Lacivert
      },
      {
        matrix: [
          [0, 1],
          [1, 1],
          [1, 0]
        ],
        color: "#4f78d8", // Açık Lacivert
      }
    ]
  },
  {
    name: "S_Shape",
    variants: [
      {
        matrix: [
          [0, 1, 1],
          [1, 1, 0]
        ],
        color: "#46d97a", // Açık Yeşil
      },
      {
        matrix: [
          [1, 0],
          [1, 1],
          [0, 1]
        ],
        color: "#46d97a", // Açık Yeşil
      }
    ]
  },
  {
    name: "Rect3x2",
    variants: [
      {
        matrix: [
          [1, 1, 1],
          [1, 1, 1]
        ],
        color: "#ffd747", // Açık Sarı
      },
      {
        matrix: [
          [1, 1],
          [1, 1],
          [1, 1]
        ],
        color: "#ffd747", // Açık Sarı
      }
    ]
  }
];

export const ALL_SHAPES: Omit<BlockShape, "id">[] = SHAPE_FAMILIES.flatMap(family => family.variants);

// Track color usage history so all specified colors appear with strictly equal probability:
// Canlı Turuncu, Ten Rengi Açık Pembe, Kırmızı (#D13A40), Canlı Mavi, Canlı Turkuaz (#00c5d6), Canlı Mor, Canlı Yeşil, Canlı Sarı
const COLOR_POOL = [
  "#ff8500", // Canlı Aydınlık Turuncu
  "#e8788e", // Ten Rengi Açık Pembe
  "#D13A40", // İstenen Kırmızı Blok (#D13A40)
  "#2f7eff", // Canlı Aydınlık Mavi
  "#00c5d6", // Canlı Aydınlık Turkuaz (Turquoise)
  "#a855f7", // Canlı Aydınlık Mor
  "#22c55e", // Canlı Aydınlık Yeşil
  "#ffc700", // Canlı Aydınlık Güneş Sarısı
];

let colorBag: string[] = [];

function getNextBalancedColor(): string {
  if (colorBag.length === 0) {
    // Refill the bag with every color exactly once and shuffle (Fair Bag Distribution / Tetris 7-bag equivalent for 12 colors)
    colorBag = [...COLOR_POOL].sort(() => Math.random() - 0.5);
  }
  return colorBag.pop()!;
}

let trayCount = 0;

// Returns 3 random shapes where all 3 blocks in the tray are guaranteed to have unique, distinct colors from each other
// (Any 3x3 pieces are strictly excluded from appearing)
export function getThreeRandomShapes(): BlockShape[] {
  trayCount++;
  const shapes: BlockShape[] = [];
  // Filter out any potential 3x3 family
  const availableFamilies = SHAPE_FAMILIES.filter(f => 
    !f.variants.some(v => v.matrix.length >= 3 && v.matrix[0].length >= 3)
  );
  const chosenColors: string[] = [];

  // Guarantee turquoise appears in the initial tray and every 2nd tray
  const mustIncludeTurquoise = (trayCount === 1 || trayCount % 2 === 0);

  for (let i = 0; i < 3; i++) {
    if (availableFamilies.length === 0) break;
    const randFamilyIdx = Math.floor(Math.random() * availableFamilies.length);
    const selectedFamily = availableFamilies.splice(randFamilyIdx, 1)[0];
    
    // Choose a random variant within the family
    const randVariantIdx = Math.floor(Math.random() * selectedFamily.variants.length);
    const selected = selectedFamily.variants[randVariantIdx];
    
    // Assign color
    let balancedColor: string;
    if (i === 0 && mustIncludeTurquoise && !chosenColors.includes("#00c5d6")) {
      balancedColor = "#00c5d6";
    } else {
      const availableColors = COLOR_POOL.filter(c => !chosenColors.includes(c));
      balancedColor = getNextBalancedColor();
      let attempts = 0;
      while (chosenColors.includes(balancedColor) && attempts < 30) {
        balancedColor = getNextBalancedColor();
        attempts++;
      }
      if (chosenColors.includes(balancedColor)) {
        if (availableColors.length > 0) {
          balancedColor = availableColors[Math.floor(Math.random() * availableColors.length)];
        }
      }
    }
    chosenColors.push(balancedColor);
    
    shapes.push({
      id: generateId(),
      matrix: JSON.parse(JSON.stringify(selected.matrix)),
      color: balancedColor,
    });
  }
  
  return shapes;
}

// Check if a block can fit at position (startRow, startCol) on the board
export function canFitAt(
  shapeMatrix: number[][],
  board: (string | null)[][], // 8x8 matrix representation
  startRow: number,
  startCol: number
): boolean {
  const shapeRows = shapeMatrix.length;
  const shapeCols = shapeMatrix[0].length;
  
  for (let r = 0; r < shapeRows; r++) {
    for (let c = 0; c < shapeCols; c++) {
      if (shapeMatrix[r][c] === 1) {
        const targetRow = startRow + r;
        const targetCol = startCol + c;
        
        // Check board bounds
        if (targetRow < 0 || targetRow >= 8 || targetCol < 0 || targetCol >= 8) {
          return false;
        }
        
        // Check if destination is already occupied
        if (board[targetRow][targetCol] !== null) {
          return false;
        }
      }
    }
  }
  
  return true;
}

// Checks if any of the given shapes can fit ANYWHERE on the board
export function anyShapeCanFit(
  shapes: BlockShape[],
  board: (string | null)[][]
): boolean {
  for (const shape of shapes) {
    const matrix = shape.matrix;
    const shapeRows = matrix.length;
    const shapeCols = matrix[0].length;
    
    let canFitAnywhere = false;
    
    // Iterate through all possible placement cells (8x8 board)
    for (let r = 0; r <= 8 - shapeRows; r++) {
      for (let c = 0; c <= 8 - shapeCols; c++) {
        if (canFitAt(matrix, board, r, c)) {
          canFitAnywhere = true;
          break;
        }
      }
      if (canFitAnywhere) break;
    }
    
    if (canFitAnywhere) {
      return true; // At least one shape can fit
    }
  }
  return false; // None of the shapes can fit anywhere
}
