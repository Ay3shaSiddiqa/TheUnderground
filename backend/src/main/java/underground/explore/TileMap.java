package underground.explore;

/**
 * x is column, z is row. All positions are integer tile centers.
 */
public final class TileMap implements java.io.Serializable {
    public static final int FLOOR = 0;
    public static final int WALL = 1;
    public static final int RUBBLE = 2;
    public static final int HAZARD = 3;
    public static final int EXIT = 4;

    private final int[][] cells;

    public TileMap(int[][] cells) {
        this.cells = copy(cells);
    }

    public static TileMap intact() {
        int[][] a = new int[14][18];
        for (int z = 0; z < 14; z++) {
            for (int x = 0; x < 18; x++) {
                if (z == 0 || z == 13 || x == 0 || x == 17) {
                    a[z][x] = WALL;
                }
            }
        }
        for (int z = 1; z < 13; z++) {
            if (z != 3 && z != 10) {
                a[z][8] = WALL;
            }
        }
        for (int x = 1; x < 17; x++) {
            if (x != 4 && x != 12 && x != 8) {
                a[6][x] = WALL;
            }
        }
        a[12][2] = EXIT;
        a[2][2] = RUBBLE;
        a[2][3] = RUBBLE;
        a[9][13] = RUBBLE;
        a[10][13] = RUBBLE;
        return new TileMap(a);
    }

    public int width() {
        return cells[0].length;
    }

    public int height() {
        return cells.length;
    }

    public boolean inside(int x, int z) {
        return x >= 0 && x < width() && z >= 0 && z < height();
    }

    public int get(int x, int z) {
        return inside(x, z) ? cells[z][x] : WALL;
    }

    public void set(int x, int z, int v) {
        if (!inside(x, z)) {
            throw new IllegalArgumentException("Out of map");
        }
        cells[z][x] = v;
    }

    public boolean walkable(int x, int z) {
        int v = get(x, z);
        return v == FLOOR || v == HAZARD || v == EXIT;
    }

    public int[][] view() {
        return copy(cells);
    }

    private static int[][] copy(int[][] a) {
        int[][] b = new int[a.length][];
        for (int i = 0; i < a.length; i++) {
            b[i] = a[i].clone();
        }
        return b;
    }
}