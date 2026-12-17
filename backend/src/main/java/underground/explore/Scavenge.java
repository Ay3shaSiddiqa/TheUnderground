package underground.explore;

import java.io.Serializable;
import java.util.*;
import static underground.explore.ItemRules.*;

/** Continuous house movement in Juniper metres. The browser sends directions only. */
public final class Scavenge implements Serializable {
    private static final long serialVersionUID = 1L;
    static final double RADIUS=.344, REACH=1.38;
    public record Spot(int id,int itemId,double x,double y,double z) implements Serializable {}
    public record Person(int id,double x,double z,double yaw) {}
    private static final List<Person> PEOPLE=List.of(
        new Person(2,5.19,2.30,-.6), new Person(3,12.57,2.12,-.68), new Person(4,17.96,2.38,.38));
    public record Enemy(int id,double x,double z,double yaw,String mode) {}
    public record Mission(int actorId,int health,int gear,List<Integer> crates,List<Enemy> enemies,int uses) {}
    public record View(double x,double z,double vx,double vz,int remainingMs,boolean ready,
                       int[] slots,int capacity,int[] deposited,List<Spot> loot,List<Person> people,
                       int[] rescued,int nearby,boolean zone,String notice,int action,Mission mission) {}
    private final ArrayList<Spot> loot=new ArrayList<>();
    private final CarryBag bag;
    private RuinsRun mission;
    private final int[] deposited=new int[16];
    private boolean[] rescued = new boolean[5];

    // Opening saves made before rescues were interactive have no rescue flags.
    private Object readResolve(){
        if(rescued==null)rescued=new boolean[5];
        return this;
    }
    public int[] rescuedIds(){
        return java.util.stream.IntStream.rangeClosed(1,4).filter(i -> i==1 || rescued[i]).toArray();
    }
    private boolean waiting(Person p){return mission==null && !rescued[p.id] && !bag.has(100+p.id);}
    private int remaining=60000,dx,dz,action;
    private boolean ready,running;
    private String notice="";
    private double x=15.92,z=6.62,vx,vz;

    public Scavenge(long seed,int day,int actor,int health,int[] gear) {
        bag=new CarryBag(gear);
        mission=new RuinsRun(seed,day,actor,health,gear,loot);
        remaining=mission.duration;
    }

    public Scavenge(long seed) {
        bag=new CarryBag(new int[16]);
        Random rng=new Random(seed);
        // Coordinates are support surfaces (x,y,z), with the base of each icon on the surface.
        place(rng,new int[]{RADIO,BOARD,CARDS}, new double[][]{
            {3.91,.57,3.70},{4.62,.57,3.48},{3.47,.70,1.62},{6.34,.70,3.68}});
        place(rng,new int[]{MAP},new double[][]{{1.12,.81,10.61},{1.43,.85,10.72}});
        place(rng,new int[]{MEDKIT},new double[][]{{10.99,1,8.72},{11.10,1,8.55}});
        place(rng,new int[]{HANDBOOK,LIGHT,SUITCASE,GUN},new double[][]{
            {14.39,1.38,.74},{19.37,.42,4.02},{15.94,.86,2.22},{16.94,.86,3.06},{18.57,.02,4.18}});
        place(rng,new int[]{MASK,AXE},new double[][]{{18.21,.58,10.83},{18.21,.58,10.1},{17.55,.02,11.75}});
        place(rng,new int[]{SPRAY,RAT_CATCHER},new double[][]{{13.12,.73,3.69},{12.83,.02,4.53},{9.37,.02,4.53}});
        place(rng,new int[]{FOOD,FOOD,FOOD,WATER,WATER,WATER,WATER,FOOD},new double[][]{
            {9.12,1,.82},{9.73,1,.82},{11.24,1,.83},{11.96,1,.83},
            {10.04,.86,3.05},{11.24,.86,3.05},{10.04,.86,3.95},{11.24,.86,3.95}});
        place(rng,new int[]{FOOD,WATER,FOOD,WATER},new double[][]{
            {13.2,1.07,9.32},{13.2,1.07,9.93},{13.2,1.07,10.55},{13.2,1.07,11.17}});
        place(rng,new int[]{WATER,FOOD,WATER,FOOD},new double[][]{
            {5.58,.47,11.78},{3.52,.86,10.92},{5.5,.86,10.04},{4.67,.70,1.6}});
    }

    private void place(Random rng,int[] items,double[][] points) {
        Collections.shuffle(Arrays.asList(points),rng);
        for(int i=0;i<items.length;i++){
            var p=points[i];
            loot.add(new Spot(loot.size()+1,items[i],p[0],p[1],p[2]));
        }
    }

    boolean clear(double x,double z) {
        if(mission!=null)return RuinsRun.clear(x,z,RADIUS);
        if(x<RADIUS || z<RADIUS || x>20-RADIUS || z>12.5-RADIUS)return false;
        for(double[] box:JuniperBounds.BOXES){
            double u=Math.max(0,Math.abs(x-box[0])-box[2]/2);
            double v=Math.max(0,Math.abs(z-box[1])-box[3]/2);
            if(u*u+v*v<RADIUS*RADIUS)return false;
        }
        for(var p:PEOPLE)if(waiting(p) && Math.hypot(x-p.x,z-p.z)<.72)return false;
        return true;
    }

    // The leaf of each open door occupies part of the nominal doorway.
    // When brushing a jamb head-on, slide toward the usable opening without
    // moving through a solid or overriding deliberate diagonal input.
    private static final double[][] DOORS={
        {2.75,5},{8.77,5},{14.63,5},{2.29,7.9},{8.06,7.9},{14.36,7.9}
    };
    private void slideAtDoor(double dt) {
        if(dx!=0 || dz==0)return;
        for(var door:DOORS){
            if(Math.abs(door[0]-x)>.62 || z<door[1]-.5 || z>door[1]+1.59)continue;
            double nudge=Math.clamp(door[0]+.12-x,-dt*2,dt*2);
            if(clear(x+nudge,z))x+=nudge;
            return;
        }
    }

    public void suspend(){ready=false;stop();}
    private void stop(){dx=dz=0; vx=vz=0;}
    public void move(int dx,int dz,boolean sprint){
        if(dx < -1 || dx>1 || dz < -1 || dz>1)throw new IllegalArgumentException("Invalid direction");
        this.dx=dx; this.dz=dz; running=sprint;
    }
    public void begin(){ready=true;}
    public boolean ready(){return ready;}
    public boolean finished(){return remaining==0;}
    public void advance(long elapsed){
        if(!ready)return;
        int ms=(int)Math.min(remaining,elapsed);
        remaining-=ms;
        double speed=(running?4.9:2.48)/Math.max(1,Math.hypot(dx,dz));
        while(ms>0){
            int step=Math.min(ms,10);
            double dt=step*.001,k=1-Math.exp(-dt*18);
            vx+=(speed*dx-vx)*k; vz+=(speed*dz-vz)*k;
            if(clear(x+vx*dt,z))x+=vx*dt;else vx=0;
            if(clear(x,z+vz*dt))z+=vz*dt;
            else {vz=0;slideAtDoor(dt);}
            if(mission!=null){
                mission.tick(step,x,z);
                if(mission.dead()){remaining=0;break;}
            }
            ms-=step;
        }
        if(finished())stop();
    }

    static boolean accessible(double x,double z,Spot p){
        if(Math.hypot(x-p.x,z-p.z)>REACH)return false;
        // Check the segment against walls and doors, permitting the supporting furniture.
        for(double[] b:JuniperBounds.BOXES){
            if(b[2]>.23 && b[3]>.23)continue;
            for(int i=1;i<=32;i++){
                double t=i/32.;
                if(Math.abs(x+(p.x-x)*t-b[0])<=b[2]/2 && Math.abs(z+(p.z-z)*t-b[1])<=b[3]/2)return false;
            }
        }
        return true;
    }
    Spot nearest(double x,double z){
        Spot best=null;
        double distance=Double.MAX_VALUE;
        for(var p:loot){
            double d=Math.hypot(x-p.x,z-p.z);
            if(d<distance && (mission==null ? accessible(x,z,p) : d<=REACH && RuinsRun.visible(x,z,p.x,p.z))){distance=d;best=p;}
        }
        // A person may be standing beside a small item. Prefer them on near ties.
        for(var person:PEOPLE){
            if(!waiting(person))continue;
            int token=100+person.id;
            var candidate=new Spot(token,token,person.x,0,person.z);
            double d=Math.hypot(x-person.x,z-person.z)-.25;
            if(d<distance && accessible(x,z,candidate)){distance=d;best=candidate;}
        }
        return best;
    }
    private boolean zone(){return Math.abs(x-16.42)<=.78 && Math.abs(z-6.43)<=.90;}
    public void take(int target){
        if(!ready || finished())return;
        var p=nearest(x,z);
        action++;
        if(p==null || p.id!=target){notice="Move closer";return;}
        if(mission!=null && mission.open(target)){notice="Crate opened";return;}
        if(!bag.add(p.itemId)){notice="Hands full";return;}
        if(p.itemId<=15)loot.remove(p);
        notice="Picked up";
    }
    public void deposit(){
        if(!ready || finished())return;
        action++;
        if(!zone()){notice="Return to the hatch";return;}
        if(mission!=null){mission.safe=true;remaining=0;stop();}
        if(bag.used()==0 && mission==null){notice="Empty hands";return;}
        boolean carryingPerson=PEOPLE.stream().anyMatch(p->bag.has(100+p.id));
        bag.deposit(deposited,rescued);
        notice=carryingPerson?"Rescue complete":"Supplies deposited";
    }
    public View view(){
        var p=nearest(x,z);
        int[] slots=bag.slots();
        return new View(x,z,vx,vz,remaining,ready,slots,slots.length,deposited.clone(),
                List.copyOf(loot),PEOPLE.stream().filter(this::waiting).toList(),rescuedIds(),p==null?0:p.id,zone(),notice,action,mission==null?null:mission.view());
    }
    public void use(){
        if(!ready || mission==null || finished())throw new IllegalStateException("No active expedition");
        String message=mission.use(x,z,bag,loot);
        if(message!=null){action++;notice=message;}
    }
    public boolean expedition(){return mission!=null;}
    public boolean worn(){return mission.worn();}
    public boolean fatigued(){return mission.elapsed()>=mission.duration*2/3;}
    public Exploration.Result result(){
        if(!expedition() || !finished())throw new IllegalStateException("Expedition incomplete");
        var m=mission.view();
        return new Exploration.Result(m.actorId(),mission.resultHealth(),mission.safe?deposited.clone():new int[16],
                mission.safe?bag.gear():new int[16],new int[0],mission.safe,!mission.safe && !mission.dead());
    }
    public World ruins(long seed){
        // Project remaining units onto the persistent expedition grid before applying blast loss.
        var world=World.intact(seed);
        int[] left=new int[16];
        for(Spot p:loot)left[p.itemId]++;
        for(var l:world.lootViews())if(l.itemId()<=15 && left[l.itemId()]--<=0)
            world.loot.remove(token->token.id()==l.id());
        return World.destroyed(world,seed);
    }
}
