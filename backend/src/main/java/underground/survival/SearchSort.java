
package underground.survival;

public final class SearchSort {

    private SearchSort() {}

    // Linear Search: Find survivor by name
    public static SurvivorView findName(SurvivorView[] a, String name) {

        for (SurvivorView s : a) {

            if (s.name().equalsIgnoreCase(name)) {
                return s;
            }
        }

        return null;
    }

    // Bubble Sort: Sort survivors by health (lowest to highest)
    public static SurvivorView[] byHealth(SurvivorView[] src) {

        SurvivorView[] a = src.clone();

        for (int end = a.length - 1; end > 0; end--) {

            for (int j = 0; j < end; j++) {

                if (a[j].health() > a[j + 1].health()) {

                    SurvivorView t = a[j];

                    a[j] = a[j + 1];

                    a[j + 1] = t;
                }
            }
        }

        return a;
    }

    // Selection Sort: Sort items by quantity (lowest to highest)
    public static ItemView[] scarcity(ItemView[] src) {

        ItemView[] a = src.clone();

        for (int i = 0; i < a.length; i++) {

            int m = i;

            for (int j = i + 1; j < a.length; j++) {

                if (a[j].quantity() < a[m].quantity()) {
                    m = j;
                }
            }

            ItemView t = a[i];

            a[i] = a[m];

            a[m] = t;
        }

        return a;
    }
}
