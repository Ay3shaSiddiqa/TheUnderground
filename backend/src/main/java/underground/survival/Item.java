

package underground.survival;

/** Stable wire IDs, never change order. Index zero is unused. */
public enum Item {

    FOOD(1, 1, true),
    WATER(2, 1, true),
    MEDKIT(3, 1, true),
    GAS_MASK(4, 1, false),
    GUN(5, 2, false),
    AXE(6, 2, false),
    RADIO(7, 2, false),
    MAP(8, 1, false),
    BOARD_GAMES(9, 2, false),
    RAT_CATCHER(10, 1, false),
    BUG_SPRAY(11, 1, true),
    FLASHLIGHT(12, 1, false),
    SUITCASE(13, 2, false),
    FIRST_AID_HANDBOOK(14, 1, false),
    PLAYING_CARDS(15, 1, false);

    public final int id;
    public final int slots;
    public final boolean consumable;

    Item(int id, int slots, boolean consumable) {
        this.id = id;
        this.slots = slots;
        this.consumable = consumable;
    }

    public static Item byId(int id) {

        Item[] items = values();

        int low = 0;
        int high = items.length - 1;

        while (low <= high) {

            int mid = (low + high) / 2;

            if (items[mid].id == id) {
                return items[mid];
            }

            if (items[mid].id < id) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        throw new IllegalArgumentException("Unknown item: " + id);
    }
}
