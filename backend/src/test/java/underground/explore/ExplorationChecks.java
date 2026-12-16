package underground.explore;

public final class ExplorationChecks {
    public static void main(String[] args) {
        // 1. Test custom singly linked EntityList (head, middle, tail removal & search)
        EntityList<Integer> a = new EntityList<>();
        a.add(1);
        a.add(2);
        a.add(3);
        assert a.remove(x -> x == 2);
        assert a.find(x -> x == 2) == null;
        assert a.size() == 2;
        assert a.remove(x -> x == 1);
        assert a.remove(x -> x == 3);
        a.add(4);
        assert a.size() == 1;

        // 2. Test CarryBag weighted slot limits (4 slots) & family rescue token (2 slots)
        int[] gear = new int[16];
        CarryBag bag = new CarryBag(gear);
        assert bag.add(5);    // Gun (2 slots)
        assert bag.add(102);  // Family token (2 slots)
        assert !bag.add(1);   // Full (4/4), must reject Food
        assert bag.used() == 4;
        assert bag.removeLoot(102);
        assert bag.add(1);

        // 3. Test TileMap and custom FIFO BFS Pathfinder
        TileMap m = TileMap.intact();
        int[] step = Pathfinder.step(m, 2, 12, 12, 3);
        assert m.walkable(step[0], step[1]);
        assert step[0] != 2 || step[1] != 12;

        // 4. Test Opening Exploration movement, cooldowns, and hatch exit
        World initial = World.intact(42);
        Exploration e = new Exploration(initial, true, 1, 100, new int[16]);
        e.input(1, 0, 1);
        e.tick();
        assert e.view().x() == 3;
        e.input(-1, 0, 2);
        for (int i = 0; i < 4; i++) {
            e.tick();
        }
        assert e.view().x() == 2;
        e.exit();
        assert e.result().safe() && e.result().rescued()[0] == 1;

        // 5. Test Destroyed World stages and Save/Restore persistence
        World destroyed = World.destroyed(initial, 42);
        assert destroyed.stage() == 1;
        int size = destroyed.loot.size();
        destroyed.advance(4);
        assert destroyed.loot.size() == size;
        destroyed.advance(11);
        assert destroyed.stage() == 2;

        World copy = World.restore(destroyed.save());
        assert copy.stage() == 2 && copy.loot.size() == destroyed.loot.size();

        // Every spawned token remains reachable as damaged passages change.
        for (int seed=0;seed<100;seed++){
            var house=World.intact(seed);
            var ruins=World.destroyed(house,seed);
            for (var world:new World[]{house,ruins}) {
                for(int day:new int[]{1,11,21}){
                    if(world==ruins) world.advance(day);
                    for(var token:world.lootViews()){
                        var route=Pathfinder.step(world.map,2,12,token.x(),token.z());
                        assert route[0]!=2 || route[1]!=12;
                    }
                }
            }
            var outing=new Exploration(ruins,false,1,100,new int[16]);
            for (int i=0;i<240;i++) {
                outing.tick();
                if(i%8!=7)continue;
                var cells=new java.util.HashSet<Integer>();
                for(var enemy:ruins.enemyViews()){
                    assert ruins.map.walkable(enemy.x(),enemy.z());
                    assert cells.add(enemy.x()+18*enemy.z());
                }
            }
        }

        // 6. Test 60-second (1,200 ticks) expedition timeout outside hatch
        Exploration expired = new Exploration(copy, false, 2, 100, new int[16]);
        expired.input(1, 0, 1);
        expired.tick();
        expired.clearInput();
        for (int i = 0; i < 1200; i++) {
            expired.tick();
        }
        assert expired.finished() && !expired.result().safe();

        System.out.println("Exploration checks passed");
    }
}