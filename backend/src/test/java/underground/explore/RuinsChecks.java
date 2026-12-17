package underground.explore;

import java.io.*;
import java.util.*;

public final class RuinsChecks {
    static Scavenge start(int seed,int actor,int kit){
        int[] gear=new int[16];
        if(kit!=0)gear[kit]=1;
        Scavenge game=new Scavenge(seed,1,actor,100,gear);
        game.begin();
        return game;
    }
    static Scavenge restore(Scavenge game) throws Exception {
        var buffer=new ByteArrayOutputStream();
        try(var out=new ObjectOutputStream(buffer)){out.writeObject(game);}
        try(var in=new ObjectInputStream(new ByteArrayInputStream(buffer.toByteArray()))){
            return (Scavenge)in.readObject();
        }
    }
    static void alongHall(Scavenge g,int direction,int ms){
        g.move(direction,0,true);
        g.advance(ms);
        g.move(0,0,false);
        g.advance(360);
    }
    static void exercise(int actor)throws Exception {
        var g=start(42,actor,0);
        assert g.view().people().isEmpty();
        assert g.view().mission().actorId()==actor;
        assert g.view().zone();
        alongHall(g,-1,800);
        assert Math.abs(g.view().x()-12)<.05;
        int water=g.view().nearby();
        assert water==1006;
        g.take(water);
        g.take(water);
        assert Arrays.equals(g.view().slots(),new int[]{2,0,0,0});
        g.deposit();
        assert !g.finished();
        g.suspend();
        var resumed=restore(g);
        resumed.advance(60000);
        assert resumed.view().remainingMs()==g.view().remainingMs();
        assert resumed.view().mission().equals(g.view().mission());
        resumed.begin();
        resumed.move(0,1,false);resumed.advance(160);resumed.move(0,0,false);resumed.advance(300);
        alongHall(resumed,-1,290);
        resumed.move(0,-1,false);resumed.advance(270);resumed.move(0,0,false);resumed.advance(300);
        assert resumed.view().nearby()==1001:resumed.view();
        resumed.take(1001);
        assert !resumed.view().mission().crates().contains(1001);
        assert resumed.view().slots()[1]==0;
        resumed.take(1001);
        resumed.move(0,1,false);resumed.advance(270);resumed.move(0,0,false);resumed.advance(300);
        alongHall(resumed,1,1090);
        resumed.deposit();
        assert resumed.finished() && resumed.result().safe();
        assert resumed.result().loot()[2]==6;
        g.begin();
        g.advance(g.view().remainingMs());
        assert g.finished() && !g.result().safe() && !g.result().timedOut() && g.result().health()==0;
        assert Arrays.stream(g.result().loot()).sum()==0;
        var fight=start(12,actor,6);
        alongHall(fight,-1,790);
        int count=fight.view().mission().enemies().size();
        fight.use();
        assert fight.view().mission().enemies().size()==count-1:fight.view().mission();
        var bare=start(12,actor,0);
        var masked=start(12,actor,4);
        for(var run:List.of(bare,masked)){
            alongHall(run,-1,790);
            run.advance(600);
        }
        // The same encounter deals the same physical hit after removing one second of exposure.
        assert Set.of(94,96).contains(bare.view().mission().health());
        assert bare.view().mission().health()+1==masked.view().mission().health();
        var hit=start(12,actor,3);
        alongHall(hit,-1,790);
        hit.advance(600);
        assert hit.view().mission().health()<100;
        hit.use();
        assert hit.view().mission().health()==100 && hit.view().mission().gear()==0;
        var wall=start(2,actor,13);
        assert wall.view().capacity()==8;
        wall.move(1,0,true);
        wall.advance(1100);
        assert wall.view().x()<17 && wall.view().vx()==0;
    }
    static void verifyFloor(){
        var grid=start(42,1,0);
        var reached=new HashSet<Integer>();
        var queue=new ArrayDeque<Integer>();
        queue.add(33*101+80);
        while(!queue.isEmpty()){
            int i=queue.removeFirst();
            if(!grid.clear(RuinsRun.x(i),RuinsRun.z(i))||!reached.add(i))continue;
            for(int offset:new int[]{1,-1,101,-101})queue.add(i+offset);
        }
        Set<List<Scavenge.Spot>> layouts=new HashSet<>();
        for(int seed=0;seed<100;seed++){
            var run=start(seed,1,0);
            var state=run.view();
            layouts.add(state.loot());
            assert state.mission().crates().size()==4:seed+" "+state.mission().crates();
            for(var p:state.loot()){
                assert reached.contains((int)Math.round(p.x()*5)+101*(int)Math.round(p.z()*5));
                assert run.nearest(p.x(),p.z()).id()==p.id();
            }
            for(var c:state.mission().enemies()){
                assert reached.contains((int)Math.round(c.x()*5)+101*(int)Math.round(c.z()*5));
                assert Math.hypot(c.x()-state.x(),c.z()-state.z())>3.7;
            }
        }
        assert layouts.size()==100;
        System.out.println("Ruins paths: "+reached.size()+" connected cells, 100 layouts");
    }
    static void drain() throws Exception {
        for(int day:new int[]{1,7,8,21,22,30}){
            int interval=day<=21 ? 1000 : 3000;
            int damage=day<=7 ? 2 : 1;
            var g=new Scavenge(42,day,1,80,new int[16]);
            g.begin();
            g.advance(interval-1);
            assert g.view().mission().health()==80;
            g.suspend();
            g=restore(g);
            g.advance(5000);
            g.begin();
            g.advance(1);
            assert g.view().mission().health()==80-damage;
            g.advance(2*interval);
            assert g.view().mission().health()==80-3*damage;
            g=restore(g);
            g.deposit();
            assert g.result().safe() && g.result().health()==80-3*damage;
            int[] mask=new int[16];
            mask[4]=1;
            var protectedRun=new Scavenge(42,day,1,80,mask);
            protectedRun.begin();
            protectedRun.advance((day<=7 ? 1000 : 2*interval)-1);
            assert protectedRun.view().mission().health()==80;
            protectedRun.advance(1);
            protectedRun=restore(protectedRun);
            protectedRun.deposit();
            assert protectedRun.result().health()==79;
            assert protectedRun.result().equipment()[4]==1;
        }
        var g=new Scavenge(42,1,1,3,new int[16]);
        g.begin();
        g.advance(1999);
        assert !g.finished() && g.view().mission().health()==1;
        g.advance(1);
        g.deposit();
        assert g.finished() && !g.result().safe() && g.result().health()==0;
    }
    static void timingAndWear(){
        String key="underground.expedition.seconds";
        String previous=System.setProperty(key,"2");
        try {
            var g=start(42,1,6);
            assert g.view().remainingMs()==2000;
            g.use();
            g.use();
            assert g.view().mission().uses()==1;
            g.advance(500);
            g.use();
            assert !g.worn();
            g.advance(500);
            g.use();
            assert g.worn() && !g.fatigued();
            g.advance(500);
            assert g.fatigued() && !g.finished();
            g.advance(500);
            g.deposit();
            assert g.result().timedOut() && !g.result().safe();
        } finally {
            if(previous==null)System.clearProperty(key);
            else System.setProperty(key,previous);
        }
    }
    public static void main(String[] args)throws Exception{
        drain();
        timingAndWear();
        verifyFloor();
        for(int actor=1;actor<=4;actor++)exercise(actor);
        System.out.println("All four explorers passed motion, collision, combat, crates, save, pickup, extraction and failure");
    }
}
