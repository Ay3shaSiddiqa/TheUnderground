package underground.explore;

import java.util.*;

public final class ScavengeChecks {
    // Flood all paths including open doorways, then verify every shuffled spawn
    // can actually be the closest collectible without stepping into a collider.
    static void verifyAccess(){
        var house=new Scavenge(0);
        int w=201;
        var seen=new BitSet();
        var queue=new ArrayDeque<Integer>();
        queue.add(66*w+159);
        var accessible=new ArrayList<Integer>();
        while(!queue.isEmpty()){
            int n=queue.removeFirst();
            if(seen.get(n))continue;
            seen.set(n);
            if(!house.clear(n%w*.1,n/w*.1))continue;
            accessible.add(n);
            for(int step:new int[]{1,-1,w,-w})queue.add(n+step);
        }
        assert !house.clear(10,5) && !house.clear(10,12.5) && !house.clear(10.64,3.47);
        assert !house.clear(8.23,5.62);
        assert !Scavenge.accessible(10,5.49,new Scavenge.Spot(1,1,10,0,4.66));
        var layouts=new HashSet<List<Scavenge.Spot>>();
        for(int seed=0;seed<100;seed++){
            var layout=new Scavenge(seed);
            var loot=layout.view().loot();
            assert loot.equals(new Scavenge(seed).view().loot());
            layouts.add(loot);
            assert loot.stream().map(Scavenge.Spot::itemId).distinct().count()==15;
            var targets=new HashSet<>(List.of(102,103,104));
            for(var item:loot)targets.add(item.id());
            for(var cell:accessible){
                var target=layout.nearest(cell%w*.1,cell/w*.1);
                if(target!=null)targets.remove(target.id());
                if(targets.isEmpty())break;
            }
            assert targets.isEmpty():"Inaccessible targets "+targets+" in "+seed;
        }
        assert layouts.size()==100;
        System.out.println("Juniper paths: "+accessible.size()+" traversable samples, 100 seeds");
    }

    public static void main(String[] args){
        verifyAccess();
        var s=new Scavenge(12);
        s.advance(90000);
        assert s.view().remainingMs()==60000;
        s.begin();
        s.move(-1,0,false);s.advance(500);
        assert Math.abs(s.view().vx()+2.48)<.01;
        s.move(-1,0,true);s.advance(500);
        assert Math.abs(s.view().vx()+4.9)<.01;
        s.move(0,-1,true);s.advance(3000);
        assert s.view().z()>5.42;
        s.move(0,0,false);s.advance(55999);
        assert !s.finished() && s.view().remainingMs()==1;
        s.advance(1);
        assert s.finished();
    }
}
