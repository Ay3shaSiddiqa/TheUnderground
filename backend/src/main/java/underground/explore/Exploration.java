package underground.explore;

/**
 * Fixed 20 Hz simulation; renderer never mutates the world.
 */
public final class Exploration implements java.io.Serializable {
    public record Result(
        int survivorId,
        int health,
        int[] loot,
        int[] equipment,
        int[] rescued,
        boolean safe,
        boolean timedOut
    ) {}

    public record View(
        String mode,
        int actorId,
        int x,
        int z,
        int health,
        int remainingMs,
        int[] slots,
        int capacity,
        int selectedItem,
        int gunUses,
        int[] deposited,
        int[] rescued,
        int[][] tiles,
        World.LootView[] loot,
        World.EnemyView[] enemies,
        int stage,
        boolean finished,
        String notice,
        int acknowledgedSequence,
        String animation,
        long animationRevision
    ) {}

    private final World world;
    private final boolean initial;
    private final int actorId;
    private final CarryBag bag;
    private final int[] deposited = new int[16];
    private final boolean[] rescued = new boolean[5];

    private int x = 2;
    private int z = 12;
    private int health;
    private int ticks = 1200;
    private boolean singleStep;
    private int dx;
    private int dz;
    private int seq = -1;
    private int cooldown;
    private int attackCooldown;
    private int gunUses = 3;
    private int selectedItem = 0;

    private long animationRevision;
    private int animationTicks;
    private boolean done;
    private boolean safe;
    private boolean timedOut;
    private String notice = "Collect supplies and return to the hatch";
    private String animation = "IDLE";

    public Exploration(World world, boolean initial, int actorId, int health, int[] gear) {
        this.world = world;
        this.initial = initial;
        this.actorId = actorId;
        this.health = health;
        this.bag = new CarryBag(gear);
    }

    public World world() {
        return world;
    }

    public void input(int dx, int dz, int sequence) {
        if (done || sequence <= seq) {
            return;
        }
        seq = sequence;
        // Keep a press released between two 50 ms ticks for one step only.
        singleStep = dx == 0 && dz == 0 && cooldown == 0 && (this.dx != 0 || this.dz != 0);
        if (singleStep) return;
        this.dx = Integer.signum(dx);
        this.dz = this.dx == 0 ? Integer.signum(dz) : 0;
    }

    public void clearInput() {
        singleStep = false;
        dx = 0;
        dz = 0;
    }

    private void cue(String clip) {
        animation = clip;
        animationRevision++;
        animationTicks = 8;
    }

    public void tick() {
        if (done) {
            return;
        }
        if (--ticks <= 0) {
            if (atExit()) {
                exit();
            } else {
                timedOut = true;
                done = true;
                notice = "Time expired outside the hatch";
            }
            return;
        }

        if (animationTicks > 0) {
            animationTicks--;
        }
        if (cooldown > 0) {
            cooldown--;
        }
        if (attackCooldown > 0) {
            attackCooldown--;
        }

        if (cooldown == 0 && (dx != 0 || dz != 0)) {
            int nx = x + dx;
            int nz = z + dz;
            if (world.map.walkable(nx, nz)) {
                x = nx;
                z = nz;
                if (animationTicks == 0) {
                    animation = "RUNNING";
                }
            } else if (animationTicks == 0) {
                animation = "IDLE";
            }
            cooldown = actorId == 3 ? 3 : 4;
            if (singleStep) clearInput();
        }

        if (dx == 0 && dz == 0 && animationTicks == 0) {
            animation = "IDLE";
        }

        if (!initial) {
            if (ticks % 20 == 0 && world.map.get(x, z) == TileMap.HAZARD && !bag.has(ItemRules.MASK)) {
                hurt(7);
            }
            if (ticks % 8 == 0) {
                enemies();
            }
        }
    }

    private void hurt(int n) {
        health = Math.max(0, health - n);
        if (health == 0) {
            done = true;
            safe = false;
            notice = "Survivor collapsed";
        }
    }

    private int distance(int ax, int az) {
        return Math.abs(ax - x) + Math.abs(az - z);
    }

    private boolean atExit() {
        return world.map.get(x, z) == TileMap.EXIT;
    }

    public void interact() {
        interact(0);
    }

    public void interact(int targetId) {
        if (done) {
            return;
        }
        if (atExit()) {
            bag.deposit(deposited, rescued);
            notice = "Supplies deposited";
            return;
        }

        World.Loot l = null;
        for (World.Loot candidate : world.loot.array(World.Loot[]::new)) {
            int d = distance(candidate.x(), candidate.z());
            if (d <= 1 && (targetId == 0 || candidate.id() == targetId) && (l == null || d < distance(l.x(), l.z()))) {
                l = candidate;
            }
        }

        if (l == null) {
            notice = "No nearby item";
            return;
        }

        final int pickedId = l.id();
        if (l.crate()) {
            if (l.locked() && !bag.has(ItemRules.AXE)) {
                notice = "Axe required";
                return;
            }
            world.loot.remove(v -> v.id() == pickedId);
            world.addLoot(l.itemId(), l.x(), l.z(), false, false);
            notice = "Crate opened";
            cue("OPENING_CRATE");
            return;
        }

        if (bag.add(l.itemId())) {
            world.loot.remove(v -> v.id() == pickedId);
            notice = "Collected " + l.itemId();
            cue("PICKUP");
        } else {
            notice = "Carrying slots full";
        }
    }

    public void drop(int itemId) {
        if (done) {
            return;
        }
        if (!atExit() && bag.removeLoot(itemId)) {
            world.addLoot(itemId, x, z, false, false);
            if (!bag.has(itemId)) selectedItem = 0;
            notice = "Dropped item";
        }
    }

    public void select(int itemId) {
        if (done) {
            return;
        }
        if (itemId == 0 || bag.has(itemId)) {
            selectedItem = itemId;
        }
    }

    public void use() {
        if (done || initial) {
            return;
        }
        if (selectedItem == ItemRules.MAP && bag.has(8)) {
            notice = "Map reveals loot markers";
            return;
        }
        if (selectedItem == ItemRules.LIGHT && bag.has(12)) {
            notice = "Flashlight reveals dark rooms";
            return;
        }
        if (selectedItem == ItemRules.MEDKIT && bag.consume(3)) {
            health = Math.min(100, health + 40);
            notice = "Medkit used";
            cue("HEALING");
            return;
        }
        if (selectedItem == ItemRules.AXE && bag.has(ItemRules.AXE)) {
            for (int[] d : new int[][]{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}) {
                int nx = x + d[0];
                int nz = z + d[1];
                if (world.map.get(nx, nz) == TileMap.RUBBLE) {
                    world.map.set(nx, nz, TileMap.FLOOR);
                    notice = "Passage cleared";
                    cue("SWING_AXE");
                    return;
                }
            }
        }
        attack();
    }

    public void attack() {
        if (done || initial || attackCooldown > 0) {
            return;
        }
        int id = selectedItem;
        int range = id == 5 ? 4 : 1;
        World.Enemy e = world.enemies.find(v -> distance(v.x, v.z) <= range);
        if (e == null) {
            notice = "No creature in range";
            return;
        }
        if (!lineClear(e.x, e.z)) {
            notice = "Creature behind an obstacle";
            return;
        }

        int damage = 5;
        if (id == 5 && bag.has(5) && gunUses > 0) {
            gunUses--;
            damage = 50;
            cue("USING_GUN");
        } else if (id == 6 && bag.has(6)) {
            damage = actorId == 1 ? 30 : 25;
            cue("SWING_AXE");
        } else if (id == 11 && e.type.equals("ROACH") && bag.consume(11)) {
            damage = 30;
            cue("USING_BUG_SPRAY");
        } else if (id != 0) {
            notice = "Equipment unavailable or ineffective";
            return;
        } else {
            cue("DEFEND");
        }

        e.health -= damage;
        attackCooldown = 10;
        if (e.health <= 0) {
            world.enemies.remove(v -> v.id == e.id);
            notice = "Creature defeated";
        } else {
            e.state = "CHASING";
            notice = "Creature hit";
        }
    }

    private boolean lineClear(int tx, int tz) {
        int px = x;
        int pz = z;
        int ax = Math.abs(tx - x);
        int az = Math.abs(tz - z);
        int sx = Integer.signum(tx - x);
        int sz = Integer.signum(tz - z);
        int err = ax - az;

        while (px != tx || pz != tz) {
            int e = 2 * err;
            if (e > -az) {
                err -= az;
                px += sx;
            }
            if (e < ax) {
                err += ax;
                pz += sz;
            }
            if (!world.map.walkable(px, pz)) {
                return false;
            }
        }
        return true;
    }

    private boolean freeForEnemy(int tx, int tz) {
        return world.map.walkable(tx,tz) && world.map.get(tx,tz)!=TileMap.EXIT
                && (tx!=x || tz!=z) && world.enemies.find(other -> other.x==tx && other.z==tz)==null;
    }

    private void enemies() {
        for (World.Enemy e : world.enemies.array(World.Enemy[]::new)) {
            if (done) {
                return;
            }
            int d = distance(e.x, e.z);
            if (d <= 1) {
                e.state = "ATTACKING";
                if (ticks % 40 == 0) {
                    hurt(switch (e.type) {
                        case "MUTANT" -> 18;
                        case "HOUND" -> 12;
                        default -> 5;
                    });
                }
            } else if (d <= 7) {
                e.state = "CHASING";
                if (e.type.equals("MUTANT") && ticks % 16 != 0) {
                    continue;
                }
                int[] p = Pathfinder.step(world.map, e.x, e.z, x, z);
                if (freeForEnemy(p[0], p[1])) {
                    e.x = p[0];
                    e.z = p[1];
                }
            } else {
                e.state = "WANDERING";
                int[][] ds = {{1, 0}, {0, 1}, {-1, 0}, {0, -1}};
                int[] v = ds[Math.floorMod(e.id + ticks / 8, 4)];
                if (freeForEnemy(e.x + v[0], e.z + v[1])) {
                    e.x += v[0];
                    e.z += v[1];
                }
            }
        }
    }

    public void exit() {
        if (done) {
            return;
        }
        if (!atExit()) {
            notice = "Return to the hatch first";
            return;
        }
        bag.deposit(deposited, rescued);
        if (initial) {
            rescued[actorId] = true;
        }
        safe = true;
        done = true;
        notice = "Returned safely";
    }

    public boolean finished() {
        return done;
    }

    public View view() {
        return new View(
            initial ? "SCAVENGING" : "EXPEDITION",
            actorId,
            x,
            z,
            health,
            Math.max(0, ticks * 50),
            bag.slots(),
            bag.capacity(),
            selectedItem,
            gunUses,
            deposited.clone(),
            rescuedIds(),
            world.tiles(),
            visibleLoot(),
            world.enemyViews(),
            world.stage(),
            done,
            notice,
            seq,
            animation,
            animationRevision
        );
    }

    private World.LootView[] visibleLoot() {
        World.LootView[] all = world.lootViews();
        if (initial) {
            return all;
        }
        World.LootView[] visible = new World.LootView[all.length];
        int n = 0;
        for (World.LootView l : all) {
            int d = distance(l.x(), l.z());
            boolean dark = l.x() >= 9 && l.z() <= 4;
            if (d <= 1 || (!dark || bag.has(12)) && (bag.has(8) || d <= (bag.has(12) ? 7 : 4))) {
                visible[n++] = l;
            }
        }
        return java.util.Arrays.copyOf(visible, n);
    }

    private int[] rescuedIds() {
        int count = 0;
        for (int i = 1; i <= 4; i++) {
            if (rescued[i]) {
                count++;
            }
        }
        int[] a = new int[count];
        int n = 0;
        for (int i = 1; i <= 4; i++) {
            if (rescued[i]) {
                a[n++] = i;
            }
        }
        return a;
    }

    public Result result() {
        if (!done) {
            throw new IllegalStateException("Still exploring");
        }
        return new Result(
            actorId,
            health,
            safe || initial ? deposited.clone() : new int[16],
            safe ? bag.gear() : new int[16],
            rescuedIds(),
            safe,
            timedOut
        );
    }
}