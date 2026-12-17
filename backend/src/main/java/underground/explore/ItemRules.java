package underground.explore;

import underground.survival.Item;

/**
 * Exploration aliases the shared item catalogue and reserves 101–104 for survivors.
 */
public final class ItemRules {
    private ItemRules() {}

    static int attackDamage(String species) {
        return switch (species) {
            case "ROACH" -> 2;
            case "RAT" -> 4;
            case "MUTANT", "HOUND" -> 5;
            default -> 3;
        };
    }

    static final double MASK_REDUCTION = 0.5;
    static int environmentalDamage(int damage, boolean masked) {
        return masked ? (int)Math.round(damage * (1 - MASK_REDUCTION)) : damage;
    }

    public static boolean expeditionKit(int id) {
        return switch(Item.byId(id)) {
            case MEDKIT, GAS_MASK, GUN, AXE, RADIO, MAP, FLASHLIGHT, SUITCASE -> true;
            default -> false;
        };
    }

    // Frozen v1 Item IDs (1 to 15)
    public static final int FOOD = Item.FOOD.id;
    public static final int WATER = Item.WATER.id;
    public static final int MEDKIT = Item.MEDKIT.id;
    public static final int MASK = Item.GAS_MASK.id;
    public static final int GUN = Item.GUN.id;
    public static final int AXE = Item.AXE.id;
    public static final int RADIO = Item.RADIO.id;
    public static final int MAP = Item.MAP.id;
    public static final int BOARD = Item.BOARD_GAMES.id;
    public static final int RAT_CATCHER = Item.RAT_CATCHER.id;
    public static final int SPRAY = Item.BUG_SPRAY.id;
    public static final int LIGHT = Item.FLASHLIGHT.id;
    public static final int SUITCASE = Item.SUITCASE.id;
    public static final int HANDBOOK = Item.FIRST_AID_HANDBOOK.id;
    public static final int CARDS = Item.PLAYING_CARDS.id;

    /**
     * Returns how many carrying slots an item or family rescue token occupies.
     * Family rescue tokens (101..104) each occupy 2 slots.
     */
    public static int slots(int id) {
        if (id >= 101 && id <= 104) {
            return 2;
        }
        return Item.byId(id).slots;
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