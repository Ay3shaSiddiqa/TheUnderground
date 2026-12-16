package underground.server;

import underground.explore.*;
import underground.survival.*;

/**
 * No Spring dependency; tests public contracts across independently compiled modules.
 */
public final class CoreIntegrationChecks {
    private static void travel(Exploration e, int tx, int tz) {
        TileMap map = new TileMap(e.view().tiles());
        int seq = e.view().acknowledgedSequence() + 1;
        while (e.view().x() != tx || e.view().z() != tz) {
            int x = e.view().x();
            int z = e.view().z();
            int[] p = Pathfinder.step(map, x, z, tx, tz);
            if (p[0] == x && p[1] == z) {
                throw new AssertionError("Unreachable tile");
            }
            e.input(p[0] - x, p[1] - z, seq++);
            int ticks = 0;
            while (e.view().x() == x && e.view().z() == z) {
                e.tick();
                if (e.finished() || ++ticks > 5) {
                    throw new AssertionError("Travel failed");
                }
            }
        }
        e.input(0, 0, seq);
    }

    public static void main(String[] args) {
        for (Item item : Item.values()) {
            assert item.slots == ItemRules.slots(item.id) : item;
        }
        World original = World.intact(19);
        Exploration e = new Exploration(original, true, 1, 100, new int[16]);
        for (int id : new int[]{102, 103, 104}) {
            World.LootView target = null;
            for (var l : e.view().loot()) {
                if (l.itemId() == id) {
                    target = l;
                }
            }
            assert target != null;
            travel(e, target.x(), target.z());
            e.interact(target.id());
            travel(e, 2, 12);
            e.interact();
        }

        // Collect a food bundle. All three other family members were rescued.
        World.LootView food = null;
        for (var l : e.view().loot()) {
            if (l.itemId() == 1) {
                food = l;
                break;
            }
        }
        assert food != null;
        travel(e, food.x(), food.z());
        e.interact(food.id());
        travel(e, 2, 12);
        e.exit();

        var opening = e.result();
        assert opening.rescued().length == 4;
        assert opening.loot()[1] == 3;
        assert opening.safe();

        SurvivalGame g = new SurvivalGame(19, SurvivalGame.Chances.DEFAULT);
        g.arrive(opening.rescued(), opening.loot());
        assert g.save().survivors().stream().filter(SurvivorView::alive).count() == 4;
        assert g.save().items().getFirst().quantity() == 3;

        World destroyed = World.destroyed(original, 19);
        assert destroyed.stage() == 1;

        // Extra stock is a deterministic test fixture, not a production cheat/API.
        int[] abundant = new int[16];
        for (int i = 1; i <= 15; i++) {
            abundant[i] = 20;
        }
        g = new SurvivalGame(19, SurvivalGame.Chances.DEFAULT);
        g.arrive(new int[]{1, 2, 3, 4}, abundant);
        while (g.day() < 4) {
            SurvivalChecks.resolve(g);
            for (var p : g.save().survivors()) {
                g.ration(p.id(), Item.FOOD);
                g.ration(p.id(), Item.WATER);
            }
            g.finishDay(g.day());
        }
        SurvivalChecks.resolve(g);
        int[] gear = new int[16];
        gear[4] = 1;
        var ticket = g.beginExpedition(1, gear);
        Exploration trip = new Exploration(destroyed, false, 1, ticket.health(), gear);
        trip.exit();
        var r = trip.result();
        g.finishExpedition(r,true);
        assert g.save().delayed()!=null;
        int due = g.save().returnDay();
        assert due >= 6 && due <= 9;
        assert g.save().items().get(3).quantity() == 19;
        try { g.finishExpedition(r,true); throw new AssertionError("Double settlement"); }
        catch (IllegalStateException expected) {}
        g = new SurvivalGame(g.save());
        while(g.day()<due) {
            SurvivalChecks.resolve(g);
            g.finishDay(g.day());
        }
        assert !g.save().survivors().getFirst().away();
        assert g.save().items().get(3).quantity() == 20;

        System.out.println("Core integration checks passed: four rescues, deposit, ID table, expedition ticket and return schedule");
    }
}