package underground.explore;

/**
 * BFS on grid, O(rows*cols). Explicit array FIFO queue; no java.util.Queue.
 */
public final class Pathfinder {
    private Pathfinder() {}

    public static int[] step(TileMap map, int x, int z, int tx, int tz) {
        int w = map.width();
        int h = map.height();
        if (!map.walkable(x, z) || !map.walkable(tx, tz)) {
            return new int[]{x, z};
        }

        int start = z * w + x;
        int target = tz * w + tx;
        if (start == target) {
            return new int[]{x, z};
        }

        int[] prev = new int[w * h];
        for (int i = 0; i < prev.length; i++) {
            prev[i] = -1;
        }

        int[] q = new int[w * h];
        int head = 0;
        int tail = 0;
        q[tail++] = start;
        prev[start] = start;

        int[] dx = {1, -1, 0, 0};
        int[] dz = {0, 0, 1, -1};

        while (head < tail && prev[target] == -1) {
            int p = q[head++];
            int px = p % w;
            int pz = p / w;
            for (int i = 0; i < 4; i++) {
                int nx = px + dx[i];
                int nz = pz + dz[i];
                if (!map.walkable(nx, nz)) {
                    continue;
                }
                int n = nz * w + nx;
                if (prev[n] != -1) {
                    continue;
                }
                prev[n] = p;
                q[tail++] = n;
            }
        }

        if (prev[target] == -1) {
            return new int[]{x, z};
        }

        int p = target;
        while (prev[p] != start) {
            p = prev[p];
        }
        return new int[]{p % w, p / w};
    }
}
