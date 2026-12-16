package underground.explore;

/**
 * Fixed array, item occupies one or two slots. Each cell is one actual slot.
 */
final class CarryBag implements java.io.Serializable {
    private final int[] loot = new int[16];
    private final int[] gear;
    private final boolean[] family = new boolean[5];
    private int capacity;

    CarryBag(int[] equipment) {
        gear = ItemRules.quantities(equipment);
        capacity = gear[13] > 0 ? 8 : 4;
        if (used() > capacity) {
            throw new IllegalArgumentException("Bag full");
        }
    }

    int used() {
        int u = 0;
        for (int i = 1; i <= 15; i++) {
            u += (gear[i] + loot[i]) * ItemRules.slots(i);
        }
        for (int i = 1; i <= 4; i++) {
            if (family[i]) {
                u += 2;
            }
        }
        return u;
    }

    int capacity() {
        return capacity;
    }

    boolean add(int id) {
        if (used() + ItemRules.slots(id) > capacity) {
            return false;
        }
        if (id >= 101) {
            if (family[id - 100]) {
                return false;
            }
            family[id - 100] = true;
        } else {
            loot[id]++;
        }
        return true;
    }

    boolean has(int id) {
        if (id >= 101 && id <= 104) {
            return family[id - 100];
        }
        return id >= 1 && id <= 15 && (gear[id] + loot[id] > 0);
    }

    boolean consume(int id) {
        if (gear[id] > 0) {
            gear[id]--;
            return true;
        }
        if (loot[id] > 0) {
            loot[id]--;
            return true;
        }
        return false;
    }

    boolean removeLoot(int id) {
        if (id >= 101 && id <= 104) {
            if (!family[id - 100]) {
                return false;
            }
            family[id - 100] = false;
            return true;
        }
        if (id < 1 || id > 15 || loot[id] == 0) {
            return false;
        }
        loot[id]--;
        return true;
    }

    int[] loot() {
        return loot.clone();
    }

    int[] gear() {
        return gear.clone();
    }

    boolean[] family() {
        return family.clone();
    }

    int[] slots() {
        int[] out = new int[capacity];
        int i = 0;
        for (int id = 1; id <= 15; id++) {
            for (int q = 0; q < gear[id] + loot[id]; q++) {
                for (int k = 0; k < ItemRules.slots(id); k++) {
                    out[i++] = id;
                }
            }
        }
        for (int id = 1; id <= 4; id++) {
            if (family[id]) {
                out[i++] = 100 + id;
                out[i++] = 100 + id;
            }
        }
        return out;
    }

    void deposit(int[] bank, boolean[] rescued) {
        for (int i = 1; i <= 15; i++) {
            bank[i] += loot[i] * (i <= 2 ? 3 : 1);
            loot[i] = 0;
        }
        for (int i = 1; i <= 4; i++) {
            if (family[i]) {
                rescued[i] = true;
                family[i] = false;
            }
        }
    }
}