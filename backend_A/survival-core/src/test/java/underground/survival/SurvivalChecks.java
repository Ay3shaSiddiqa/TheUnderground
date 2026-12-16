package underground.survival;

/** Run with java -ea; no third-party test dependency needed. */
public class SurvivalChecks {

    private static int[] supplies() {
        int[] a = new int[16];
        for (int i = 1; i <= 15; i++) {
            a[i] = (i <= 2) ? 250 : 20;
        }
        return a;
    }

    private static void resolve(SurvivalGame g) {
        while (g.view().event() != null && g.view().ending().equals("NONE")) {
            var e = g.view().event();
            int choice = e.choices()[0].enabled() ? 0 : 1;
            if (!e.choices()[choice].enabled()) {
                throw new AssertionError("No available choice");
            }
            g.resolve(e.id(), choice);
        }
    }

    public static void main(String[] args) {
        // 1. Test Inventory BST and IN/POST traversals
        Inventory bst = new Inventory();
        bst.add(4, 3);
        assert bst.qty(4) == 3;
        bst.take(4, 1);
        assert bst.qty(4) == 2;
        assert bst.traverse("IN")[0] == 1;
        assert bst.traverse("POST")[14] == 8;

        // 2. Test FIFO IntQueue
        IntQueue q = new IntQueue();
        q.offer(3);
        q.offer(4);
        assert q.poll() == 3 && q.poll() == 4 && q.peek() == 0;

        // 3. Test LIFO Journal Stack
        Journal j = new Journal();
        j.push("old");
        j.push("new");
        assert j.pop().equals("new") && j.peek().equals("old");

        // 4. Test Sorted Linked List Schedule (including same-day FIFO order)
        Schedule sc = new Schedule();
        sc.add(5, 2);
        sc.add(3, 1);
        sc.add(5, 3);
        assert sc.pollDue(2) == null;
        assert sc.pollDue(5).eventId() == 1;
        assert sc.pollDue(5).eventId() == 2;
        assert sc.pollDue(5).eventId() == 3;

        // 5. Full 30-day seeded playthrough + Expedition + Save/Restore
        SurvivalGame g = new SurvivalGame(123);
        g.start(supplies(), new int[]{1, 2, 3, 4});

        while (g.view().ending().equals("NONE")) {
            resolve(g);
            if (!g.view().ending().equals("NONE")) {
                break;
            }

            if (g.view().day() == 4) {
                int[] gear = new int[16];
                gear[4] = 1;
                var t = g.beginExpedition(1, gear);
                assert t.health() > 0;
                int[] loot = new int[16];
                loot[1] = 3;
                g.finishExpedition(new SurvivalGame.ReturnData(1, t.health(), loot, gear, true, false));
            }

            for (var s : g.view().survivors()) {
                if (s.alive() && !s.away()) {
                    if (s.sick() || s.injured()) {
                        g.medkit(s.id());
                    }
                    g.ration(s.id(), true, true);
                }
            }

            if (g.view().day() == 8) {
                var before = g.save();
                g = SurvivalGame.restore(before);
                assert g.view().day() == 8;
                assert g.view().inventory()[0].quantity() == before.inventory()[0].quantity();
            }

            g.endDay();
        }

        assert g.view().day() == 30;
        assert g.view().ending().equals("PERFECT_SURVIVAL");

        // 6. Test Extinction ending
        SurvivalGame lost = new SurvivalGame(7);
        lost.start(new int[16], new int[0]);
        assert lost.view().ending().equals("EXTINCTION");

        // 7. Test Linear Search
        assert SearchSort.findName(g.view().survivors(), "Henry").id() == 1;

        System.out.println("Survival checks passed: " + g.view().ending());
    }
}