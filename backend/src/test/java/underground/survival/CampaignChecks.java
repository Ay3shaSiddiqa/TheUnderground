package underground.survival;
import java.util.*;
import java.io.*;
import underground.explore.ItemRules;
import underground.explore.Scavenge;

public final class CampaignChecks {
    static long time=1000;
    static Campaign g=new Campaign();
    static void act(String op, String... data){
        var args=new HashMap<String,String>();
        args.put("op",op);
        args.put("revision",Long.toString(g.revision));
        for(int i=0;i<data.length;i+=2)args.put(data[i],data[i+1]);
        g.command(args,time);
    }
    private static void transfer(boolean opening) {
        int seed = 0;
        do {
            assert seed < 5000;
            act("new","layout","grid","seed",String.valueOf(++seed));
            if (!opening) { act("exit"); act("leave","layout","grid","id","1"); }
        } while (Arrays.stream(g.view().trip().loot()).noneMatch(l -> l.x()==3 && l.z()==12 && l.itemId()==1));
        act("move","x","1","z","0");
        act("move","x","0","z","0");
        time+=50;
        act("take");
        assert g.view().trip().x()==3;
        assert g.view().trip().slots()[0]==1;
        act("move","x","-1","z","0");
        time+=200;
        act("take");
        act("take");
        assert g.view().trip().deposited()[1]==3;
        act("exit");
        act("state");
        assert g.view().stock().getFirst().quantity()==3;
        act("ration","id","1","item","1");
        assert g.view().stock().getFirst().quantity()==2 && g.view().people().getFirst().fed();
        act("ration","id","1","item","1");
        assert g.view().stock().getFirst().quantity()==3 && !g.view().people().getFirst().fed();
        try { g.command(Map.of("op","next","day","1","revision","0"),time); throw new AssertionError(); }
        catch (IllegalStateException expected) { assert g.view().day()==1; }
        if (!opening) {
            act("next","day","1");
            act("leave","layout","grid","id","1");
            assert Arrays.stream(g.view().trip().loot()).noneMatch(l -> l.x()==3 && l.z()==12);
        }
    }
    // Exercise the public command boundary, including every tile of the opening.
    private static void walkTo(int tx,int tz) {
        var view=g.view().trip();
        var grid=new underground.explore.TileMap(view.tiles());
        int x=view.x(), z=view.z();
        while(x!=tx || z!=tz){
            var next=underground.explore.Pathfinder.step(grid,x,z,tx,tz);
            assert x!=next[0] || z!=next[1];
            act("move","x",Integer.toString(next[0]-x),"z",Integer.toString(next[1]-z));
            x=next[0];z=next[1];time+=200;
        }
        act("move","x","0","z","0");
        assert g.view().trip().x()==tx && g.view().trip().z()==tz;
    }

    private static void rescue(int seed) {
        act("new","layout","grid","seed",String.valueOf(seed));
        // One survivor, four slots. Fetch the nearest remaining token of each type.
        for (int[] batch:new int[][]{{7,8,12},{1,1,1,1},{2,2,2,2},{2,14,3,11}}) {
            for(int id:batch){
                var t=g.view().trip();
                var target=Arrays.stream(t.loot()).filter(l -> l.itemId()==id)
                        .min(Comparator.comparingInt(l -> Math.abs(l.x()-t.x())+Math.abs(l.z()-t.z()))).orElseThrow();
                walkTo(target.x(),target.z());
                act("take");
            }
            walkTo(2,12);
            act("take");
        }
        long remaining=g.view().trip().remainingMs();
        act("exit");
        assert g.view().stock().get(0).quantity()==12 && g.view().stock().get(1).quantity()==15;
        while(g.view().ending()==null){
            var v=g.view();
            String day=Integer.toString(v.day());
            var actor=v.people().getFirst();
            if(actor.daysWithoutFood()>=2 && v.stock().get(0).quantity()>0)act("ration","id","1","item","1");
            if(actor.daysWithoutWater()>=1 && v.stock().get(1).quantity()>0)act("ration","id","1","item","2");
            for(var e:v.events()){
                var yes=EventCatalog.find(e.id()).yes();
                boolean accept=yes.required()==0 || (yes.required()>2 &&
                        g.view().stock().get(yes.required()-1).condition().equals("AVAILABLE"));
                act("decide","day",day,"id",String.valueOf(e.id()),"choice",accept?"0":"1");
                if(g.view().ending()!=null)break;
            }
            if(g.view().ending()==null)act("next","day",day);
        }
        System.out.println("Hatch to "+g.view().ending()+" day "+g.view().day()+" with "+remaining+" ms left upstairs, seed "+seed);
        assert g.view().day()==30 && g.view().ending().equals("MILITARY_RESCUE");
    }
    private static Scavenge.View house(){ return g.view().opening(); }
    private static void travel(double tx,double tz) {
        for(int i=0;i<240;i++){
            var s=house();
            double dx=tx-s.x(), dz=tz-s.z();
            if(Math.abs(dx)<.04 && Math.abs(dz)<.04)return;
            int x=Math.abs(dx)<.04?0:(int)Math.signum(dx);
            int z=x==0?(int)Math.signum(dz):0;
            act("move","x",""+x,"z",""+z);
            time+=20;
            act("state");
        }
        throw new AssertionError("Stuck at "+house().x()+","+house().z());
    }
    private static void collect(){
        int n=house().loot().size(),target=house().nearby();
        assert target!=0;
        act("take","id",""+target);
        assert house().loot().size()==n-1;
        act("take","id",""+target);
        assert house().loot().size()==n-1;
    }
    private static void juniper()throws Exception{
        act("new","seed","88");
        time+=95000;act("state");
        assert house().remainingMs()==60000 && !house().ready();
        act("ready");time+=125;act("ready");
        assert house().remainingMs()==59875;
        travel(14.45,10.10);
        travel(13.96,10.10);
        act("pause");
        var bytes=new ByteArrayOutputStream();
        try(var out=new ObjectOutputStream(bytes)){out.writeObject(g);}
        try(var in=new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray()))){g=(Campaign)in.readObject();}
        int before=house().remainingMs();
        time+=90000;act("pause");act("ready");
        assert house().remainingMs()==before;
        collect();collect();collect();
        travel(13.96,10.52);
        collect();
        assert Arrays.stream(house().slots()).allMatch(i->i==1 || i==2);
        act("deposit");
        assert Arrays.stream(house().deposited()).sum()==0;
        travel(17.41,10.52);
        int target=house().nearby();
        assert target>0;
        act("take","id",""+target);
        assert house().notice().equals("Hands full") && house().nearby()==target;
        travel(14.45,6.60);travel(16.20,6.60);
        assert house().zone();
        act("deposit");act("deposit");
        assert house().deposited()[1]==6 && house().deposited()[2]==6;
        assert Arrays.stream(house().slots()).sum()==0;
        travel(14.82,4.10);travel(18,4.10);travel(18,3.36);
        assert house().nearby()==104:house().nearby();
        act("take","id","104");act("take","id","104");
        assert Arrays.equals(house().slots(),new int[]{104,104,0,0});
        assert house().people().size()==2 && house().rescued().length==1;
        travel(18,4.10);travel(14.82,6.60);travel(16.20,6.60);
        act("deposit");act("deposit");
        assert Arrays.equals(house().rescued(),new int[]{1,4}) && house().people().size()==2;
        travel(14.45,10.10);
        travel(17.41,10.10);
        collect();
        time+=house().remainingMs()-1;
        act("state");
        assert house().remainingMs()==1;
        time++;act("state");act("state");
        assert house()==null && g.view().day()==1;
        assert g.view().people().stream().allMatch(p->p.alive()==(p.id()==1 || p.id()==4));
        for(var item:g.view().stock())assert item.quantity()==(item.id()<=2?6:0);
        act("leave","id","4");act("ready");act("deposit");
        assert g.view().stock().getFirst().quantity()==6;
        System.out.println("Juniper readiness, restore, capacity, pickup, deposit and Day 1 passed");
    }
    private static void exhaustedExplorer() {
        for(boolean grid:new boolean[]{false,true}){
            act("new","layout","grid","seed","23");
            act("exit");
            for(int day=1;day<=3;day++){
                for(var e:g.view().events())
                    act("decide","day",""+day,"id",""+e.id(),"choice","1");
                act("next","day",""+day);
            }
            var before=g.view().people().getFirst();
            assert before.exhausted() && before.health()<100 && !before.sick() && !before.injured() : before;
            act("leave","id","1","layout",grid?"grid":"3d");
            assert (grid?g.view().trip().health():house().mission().health())==100;
            var away=g.view().people().getFirst();
            assert away.health()==100 && away.away();
            assert away.daysWithoutFood()==3 && away.daysWithoutWater()==3;
            assert away.hunger()==before.hunger() && away.thirst()==before.thirst();
            if(!grid){
                act("ready");
                time+=1000;
                act("deposit");
                var returned=g.view().people().getFirst();
                assert returned.health()==98 && returned.injured();
            }
        }
    }

    private static void ruinsTrip() throws Exception {
        for(int actor=1;actor<=4;actor++){
            act("new","layout","grid","seed","12");
            if(actor>1){
                int token=100+actor;
                var person=Arrays.stream(g.view().trip().loot()).filter(l->l.itemId()==token).findFirst().orElseThrow();
                walkTo(person.x(),person.z());act("take");walkTo(2,12);act("take");
            }
            act("exit");
            act("leave","id",""+actor);
            assert house().mission().actorId()==actor && g.view().people().get(actor-1).away();
            time+=65000;act("ready");
            assert house().remainingMs()==60000;
            act("move","x","-1","z","0","run","1");time+=790;
            act("move","x","0","z","0");time+=960;act("state");
            int health=house().mission().health();
            assert health>0 && health<100;
            act("move","x","1","z","0","run","1");time+=790;
            act("move","x","0","z","0");time+=360;act("state");
            assert house().zone();
            health=house().mission().health();
            long revision=g.revision;
            act("deposit");
            var returned=g.view().people().get(actor-1);
            assert returned.health()==health && returned.injured() && !returned.away();
            assert g.view().report().contains(returned.name());
            try {g.command(Map.of("op","deposit","revision",""+revision),time);throw new AssertionError();}
            catch(IllegalStateException expected){assert g.diagnostics("IN").statistics().tripsReturned()==1;}
        }
        // Use an extended trip to exercise lethal exposure before the deadline.
        String key="underground.expedition.seconds";
        String previous=System.setProperty(key,"120");
        try {
            act("new","layout","grid","seed","42");act("exit");
            act("leave","id","1");act("ready");
            act("move","x","-1","z","0","run","1");time+=800;
            act("move","x","0","z","0");time+=300;act("state");
            act("take","id",""+house().nearby());
            assert house().slots()[0]==2;
            time+=100000;act("deposit");
            assert g.view().ending().equals("DECEASED") && g.view().stock().get(1).quantity()==0;
            assert g.view().report().contains("lost in the ruins");

            System.setProperty(key,"3");
            act("new","layout","grid","seed","42");act("exit");
            act("leave","id","1");act("ready");
            time+=house().remainingMs();act("deposit");
            assert g.view().ending().equals("DECEASED") && g.view().report().contains("missed");
        } finally {
            if(previous==null)System.clearProperty(key);
            else System.setProperty(key,previous);
        }
        System.out.println("3D campaign damage, one-time settlement, expiry and loss passed");
    }

    private static void infestations() throws Exception {
        // Seed 23 schedules both raids followed by both delayed incidents.
        int seed=23;
        act("new","layout","grid","seed",""+seed);
        for(int id:new int[]{1,2,11,10}){
            var target=Arrays.stream(g.view().trip().loot()).filter(l -> l.itemId()==id).findFirst().orElseThrow();
            walkTo(target.x(),target.z());
            act("take");
            walkTo(2,12);
            act("take");
        }
        act("exit");
        boolean rats=false, roaches=false, both=false;
        for(int d=1;d<10 && g.view().ending()==null;d++){
            assert g.view().rats()==rats && g.view().roaches()==roaches;
            if(d%2==0 && g.view().stock().get(1).quantity()>0)act("ration","id","1","item","2");
            for(var e:g.view().events()){
                var before=g.view().stock();
                boolean clear=(e.id()==32 || e.id()==33) && e.actions().getFirst().enabled();
                act("decide","day",""+d,"id",""+e.id(),"choice",clear?"0":"1");
                var delta=g.view().events().stream().filter(a -> a.id()==e.id()).findFirst().orElseThrow().delta();
                for(var item:g.view().stock())
                    assert delta[item.id()]==item.quantity()-before.get(item.id()-1).quantity();
                if(e.id()==1 || e.id()==32)roaches=!clear;
                if(e.id()==2 || e.id()==33)rats=!clear;
                assert g.view().rats()==rats && g.view().roaches()==roaches;
                if(rats && roaches && !both){
                    both=true;
                    var bytes=new ByteArrayOutputStream();
                    try(var out=new ObjectOutputStream(bytes)){out.writeObject(g);}
                    try(var in=new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray()))){g=(Campaign)in.readObject();}
                    assert g.view().rats() && g.view().roaches();
                }
                if(both && !rats && !roaches){
                    System.out.println("Both infestations persisted and cleared independently, seed "+seed);
                    return;
                }
                if(g.view().ending()!=null)break;
            }
            if(g.view().ending()==null)act("next","day",""+d);
        }
        throw new AssertionError("Missing joint infestation coverage");
    }
    public static void main(String[] args)throws Exception{
        for(var i:Item.values()) assert ItemRules.slots(i.id)==i.slots;
        var bag=new Inventory();
        bag.add(1,2); bag.take(1,1);
        for(int i=0;i<15;i++)assert bag.traverse("IN")[i]==i+1;
        var roster=new Roster();
        for(int i=1;i<=4;i++)roster.add(new Survivor(i,"A",""));
        roster.find(1).away=true;
        var duty=new DutyRing(); duty.rebuild(roster.active(),1);
        assert duty.take(roster)==2 && duty.take(roster)==3;
        roster.find(3).hurt(100); roster.removeDead(); assert roster.active().length==3;
        var journal=new Journal();journal.push("a");journal.push("b");assert journal.pop().equals("b");
        var queue=new IntQueue();queue.offer(3);queue.offer(2);assert queue.poll()==3;
        var timed=new Schedule();timed.add(4,1);timed.add(3,2);timed.add(3,3);
        assert timed.pollDue(2)==null && timed.pollDue(3).eventId()==2 && timed.pollDue(3).eventId()==3;
        infestations();
        juniper();
        exhaustedExplorer();
        ruinsTrip();
        rescue(42);
        transfer(true);
        transfer(false);
        act("new","layout","grid","seed","44");
        assert g.view().trip().remainingMs()==60000;
        act("move","x","1","z","0");time+=50;act("pause");
        time+=20000;act("pause");assert g.view().trip().remainingMs()==59950;
        act("move","x","-1","z","0");time+=200;act("exit");
        assert g.view().trip()==null && g.view().people().getFirst().alive();
        act("leave","layout","grid","id","1");
        assert g.view().people().getFirst().away();
        var bytes=new ByteArrayOutputStream();
        try(var out=new ObjectOutputStream(bytes)){out.writeObject(g);}
        try(var in=new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray()))){g=(Campaign)in.readObject();}
        act("exit");assert !g.view().people().getFirst().away();
        try{act("exit");throw new AssertionError();}catch(IllegalArgumentException expected){}
        act("next","day","1");
        assert g.view().day()==2;
        act("new","layout","grid","seed","45");act("move","x","1","z","0");time+=60001;act("state");
        assert "DECEASED".equals(g.view().ending());
        System.out.println("Campaign and data structure checks passed");
    }
}
