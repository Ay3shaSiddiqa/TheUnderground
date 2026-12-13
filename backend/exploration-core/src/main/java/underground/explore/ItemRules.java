package underground.explore;

/**
 * Wire ID table; pure data contract, not a dependency on the survival module.
 */
public final class ItemRules {
    private ItemRules() {}

    // Frozen v1 Item IDs (1 to 15)
    public static final int FOOD = 1;
    public static final int WATER = 2;
    public static final int MEDKIT = 3;
    public static final int MASK = 4;
    public static final int GUN = 5;
    public static final int AXE = 6;
    public static final int RADIO = 7;
    public static final int MAP = 8;
    public static final int BOARD = 9;
    public static final int RAT_CATCHER = 10;
    public static final int SPRAY = 11;
    public static final int LIGHT = 12;
    public static final int SUITCASE = 13;
    public static final int HANDBOOK = 14;
    public static final int CARDS = 15;

    // Index 0 is unused; indices 1..15 map to each item's carrying slot cost
    private static final int[] SLOTS = {
        0, 1, 1, 1, 1, 2, 2, 2, 1, 2, 1, 1, 1, 2, 1, 1
    };

    /**
     * Returns how many carrying slots an item or family rescue token occupies.
     * Family rescue tokens (101..104) each occupy 2 slots.
     */
    public static int slots(int id) {
        if (id >= 101 && id <= 104) {
            return 2;
        }
        if (id < 1 || id > 15) {
            throw new IllegalArgumentException("Invalid item");
        }
        return SLOTS[id];
    }

    /**
     * Validates and defensively clones a 16-element quantity array (index 0 must be 0).
     */
    public static int[] quantities(int[] a) {
        if (a == null || a.length != 16 || a[0] != 0) {
            throw new IllegalArgumentException("Expected int[16]");
        }
        for (int q : a) {
            if (q < 0 || q > 999) {
                throw new IllegalArgumentException("Invalid quantity");
            }
        }
        return a.clone();
    }
}