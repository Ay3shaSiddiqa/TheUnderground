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

    public static void resolve(SurvivalGame g) {
        for (var incident : g.events()) {
            if (incident.choice() >= 0 || g.ending()!=null) continue;
            var yes = EventCatalog.find(incident.id()).yes();
            var id = yes.required();
            var stock = g.save().items();
            boolean enabled = id==0 || (stock.get(id-1).condition().equals("AVAILABLE")
                    && stock.get(id-1).quantity() >= yes.cost());
            g.resolve(g.day(),incident.id(),enabled ? 0 : 1);
        }
    }

    public static void main(String[] args) {
        var departure = new SurvivalGame(42, SurvivalGame.Chances.DEFAULT);
        var stock = supplies();
        stock[4]=0;
        departure.arrive(new int[]{1,2},stock);
        for(int id:new int[]{3,4,5,6,7,8,12,13}) {
            int[] gear = new int[16];
            gear[id]=1;
            try {
                departure.beginExpedition(1,gear);
                throw new AssertionError("Accepted invalid equipment "+id);
            } catch (IllegalArgumentException expected) {
                assert !departure.save().survivors().getFirst().away();
            }
        }
        assert departure.beginExpedition(1,new int[16]).survivorId()==1;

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
        SurvivalGame g = new SurvivalGame(123, SurvivalGame.Chances.DEFAULT);
        assert g.save().items().stream().allMatch(i -> i.quantity()==0);
        g.arrive(new int[]{1, 2, 3, 4}, supplies());
        try { new SurvivalGame(g.save()).arrive(new int[]{1}, supplies()); throw new AssertionError("Second arrival"); }
        catch (IllegalStateException expected) {}

        while (g.ending()==null) {
            resolve(g);
            if (g.ending()!=null) {
                break;
            }

            if (g.day() == 4) {
                int[] gear = new int[16];
                gear[4] = 1;
                var t = g.beginExpedition(1, gear);
                assert t.health() > 0;
                int[] loot = new int[16];
                loot[1] = 3;
                g.finishExpedition(new underground.explore.Exploration.Result(1,t.health(),loot,gear,new int[0],true,false),true);
            }

            for (var s : g.save().survivors()) {
                if (s.alive() && !s.away()) {
                    if (s.sick() || s.injured()) {
                        g.treat(s.id());
                    }
                    g.ration(s.id(), Item.FOOD);
                    g.ration(s.id(), Item.WATER);
                }
            }

            if (g.day() == 8) {
                var before = g.save();
                g = new SurvivalGame(before);
                assert g.day() == 8;
                assert g.save().items().getFirst().quantity() == before.items().getFirst().quantity();
            }

            g.finishDay(g.day());
        }

        assert g.day() == 30;
        assert g.outcome().equals("PERFECT_SURVIVAL");

        // 6. Test Extinction ending
        SurvivalGame lost = new SurvivalGame(7, SurvivalGame.Chances.DEFAULT);
        lost.arrive(new int[0], new int[16]);
        assert lost.outcome().equals("EXTINCTION");

        // 7. Test Linear Search
        assert SearchSort.findName(g.save().survivors().toArray(SurvivorView[]::new), "Ahsan").id() == 1;

        System.out.println("Survival checks passed: " + g.outcome());
    }
}