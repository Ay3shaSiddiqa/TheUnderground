package underground.explore;

import java.util.Random;

/**
 * Persistent world state. The immutable snapshot is used for save/load, never directly mutated by UI.
 */
public final class World implements java.io.Serializable {
    public record Loot(int id, int itemId, int x, int z, boolean crate, boolean locked) implements java.io.Serializable {}
    public record LootView(int id, int itemId, int x, int z, boolean crate, boolean locked) implements java.io.Serializable {}
    public record EnemyView(int id, String type, int x, int z, int health, String state) {}
    public record Data(int[][] tiles, Loot[] loot, EnemyView[] enemies, int nextId, int stage, long seed) {}

    public static final class Enemy implements java.io.Serializable {
        public final int id;
        public final String type;
        public int x;
        public int z;
        public int health;
        public String state = "WANDERING";

        Enemy(int id, String type, int x, int z, int health) {
            this.id = id;
            this.type = type;
            this.x = x;
            this.z = z;
            this.health = health;
        }

        EnemyView view() {
            return new EnemyView(id, type, x, z, health, state);
        }
    }

    final TileMap map;
    final EntityList<Loot> loot = new EntityList<>();
    final EntityList<Enemy> enemies = new EntityList<>();
    private int nextId = 1;
    private int stage = 0;
    private final long seed;

    private World(TileMap map, long seed) {
        this.map = map;
        this.seed = seed;
    }

    public static World intact(long seed) {
        World w = new World(TileMap.intact(), seed);
        Random rng = new Random(seed);
        for (int id = 1; id <= 15; id++) {
            w.spawnLoot(id, false, false, rng);
        }
        for (int i = 0; i < 14; i++) {
            w.spawnLoot(i % 2 == 0 ? 1 : 2, false, false, rng);
        }
        // Family rescue tokens. Ahsan (1) is the controlled character.
        w.addLoot(102, 4, 3, false, false);
        w.addLoot(103, 12, 3, false, false);
        w.addLoot(104, 14, 10, false, false);
        return w;
    }

    public static World destroyed(World initial, long seed) {
        World w = new World(new TileMap(initial.map.view()), seed);
        Random rng = new Random(seed ^ 0x5eedL);
        for (Loot l : initial.loot.array(Loot[]::new)) {
            if (l.itemId() <= 15 && rng.nextInt(100) < 70) {
                w.addLoot(l.itemId(), l.x(), l.z(), false, false);
            }
        }
        w.advance(4);
        return w;
    }

    private boolean free(int x, int z) {
        return map.get(x, z) == TileMap.FLOOR
            && loot.find(l -> l.x() == x && l.z() == z) == null
            && enemies.find(e -> e.x == x && e.z == z) == null;
    }

    void addLoot(int item, int x, int z, boolean crate, boolean locked) {
        loot.add(new Loot(nextId++, item, x, z, crate, locked));
    }

    private void spawnLoot(int item, boolean crate, boolean locked, Random rng) {
        for (int t = 0; t < 300; t++) {
            int x = 1 + rng.nextInt(map.width() - 2);
            int z = 1 + rng.nextInt(map.height() - 2);
            if (free(x, z)
                && !(x == 2 && z >= 10)
                && !(z == 3 && (x == 4 || x == 12))
                && !(z == 10 && x == 14)) {
                addLoot(item, x, z, crate, locked);
                return;
            }
        }
    }

    private void spawnEnemy(String type, int hp, Random rng) {
        for (int t = 0; t < 300; t++) {
            int x = 1 + rng.nextInt(map.width() - 2);
            int z = 1 + rng.nextInt(map.height() - 2);
            if (free(x, z) && Math.abs(x - 2) + Math.abs(z - 12) > 4) {
                enemies.add(new Enemy(nextId++, type, x, z, hp));
                return;
            }
        }
    }

    public void advance(int day) {
        int target = day >= 21 ? 3 : day >= 11 ? 2 : day >= 4 ? 1 : 0;
        while (stage < target) {
            stage++;
            Random rng = new Random(seed + stage * 7919L);
            if (stage == 1) {
                map.set(8, 4, TileMap.FLOOR);
                map.set(11, 9, TileMap.HAZARD);
                map.set(12, 9, TileMap.HAZARD);
                spawnEnemy("RAT", 20, rng);
                spawnEnemy("ROACH", 15, rng);
            }
            if (stage == 2) {
                map.set(5, 6, TileMap.FLOOR);
                map.set(14, 8, TileMap.HAZARD);
                spawnEnemy("HOUND", 50, rng);
            }
            if (stage == 3) {
                map.set(15, 6, TileMap.FLOOR);
                map.set(15, 7, TileMap.HAZARD);
                spawnEnemy("MUTANT", 100, rng);
            }
            for (int i = 0; i < 7; i++) {
                spawnLoot(i < 3 ? 1 : i < 6 ? 2 : 3, true, i % 3 == 0, rng);
            }
        }
    }

    public int stage() {
        return stage;
    }

    public int[][] tiles() {
        return map.view();
    }

    public LootView[] lootViews() {
        Loot[] a = loot.array(Loot[]::new);
        LootView[] v = new LootView[a.length];
        for (int i = 0; i < a.length; i++) {
            Loot l = a[i];
            v[i] = new LootView(l.id(), l.crate() ? 0 : l.itemId(), l.x(), l.z(), l.crate(), l.locked());
        }
        return v;
    }

    public EnemyView[] enemyViews() {
        Enemy[] a = enemies.array(Enemy[]::new);
        EnemyView[] v = new EnemyView[a.length];
        for (int i = 0; i < a.length; i++) {
            v[i] = a[i].view();
        }
        return v;
    }

    public Data save() {
        return new Data(map.view(), loot.array(Loot[]::new), enemyViews(), nextId, stage, seed);
    }

    public static World restore(Data d) {
        World w = new World(new TileMap(d.tiles()), d.seed());
        for (Loot l : d.loot()) {
            w.loot.add(l);
        }
        for (EnemyView v : d.enemies()) {
            Enemy e = new Enemy(v.id(), v.type(), v.x(), v.z(), v.health());
            e.state = v.state();
            w.enemies.add(e);
        }
        w.nextId = d.nextId();
        w.stage = d.stage();
        return w;
    }
}