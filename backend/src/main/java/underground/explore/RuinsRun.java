package underground.explore;

import java.io.Serializable;
import java.util.*;
import static underground.explore.ItemRules.*;

/** Persistent expedition-specific state. Scavenge owns motion, time, pickups and the bag. */
final class RuinsRun implements Serializable {
    private static final long serialVersionUID=1L;
    private static final int WIDTH=101;
    private static final int[] STEPS={-1,1,-WIDTH,WIDTH};
    private static final int[] FLOOR=flood();

    private static final double[][] FIRES={{6,1.43},{12.2,1.43},{5.93,10.06},{17.5,10.2}};
    final int actor,duration;
    private int health,gear,elapsed,nextUse,nextHit,nextSmoke,uses;
    private final int exposureIntervalMs, exposureDamage;
    boolean safe;
    private final List<Creature> pack=new ArrayList<>();
    private final List<Integer> crates=new ArrayList<>();
    private final Random random;

    private static final class Creature implements Serializable {
        final int id;
        double x,z,yaw;
        int hp=2,until;
        String mode="Idle";
        Creature(int id,double x,double z){this.id=id;this.x=x;this.z=z;}
    }
    static double x(int cell){return (cell%WIDTH)*.2;}
    static double z(int cell){return (cell/WIDTH)*.2;}
    static boolean clear(double x,double z,double radius){
        if(x<radius || x>20-radius || z<radius || z>12.5-radius)return false;
        for(var b:RuinsBounds.BOXES){
            double dx=Math.max(0,Math.abs(x-b[0])-b[2]*.5);
            double dz=Math.max(0,Math.abs(z-b[1])-b[3]*.5);
            if(dx*dx+dz*dz<radius*radius)return false;
        }
        return true;
    }
    // Only sample positions connected to the hatch by an actual walkable path.
    private static int[] flood(){
        int[] queue=new int[WIDTH*64];
        boolean[] seen=new boolean[queue.length];
        queue[0]=33*WIDTH+80;
        seen[queue[0]]=true;
        int tail=1;
        for(int head=0;head<tail;head++)for(int step:STEPS){
            int cell=queue[head]+step;
            if(seen[cell])continue;
            seen[cell]=true;
            if(clear(x(cell),z(cell),Scavenge.RADIUS))queue[tail++]=cell;
        }
        return Arrays.copyOf(queue,tail);
    }
    static boolean visible(double x,double z,double tx,double tz){
        int steps=(int)Math.ceil(Math.hypot(tx-x,tz-z)*15);
        for(int i=1;i<steps;i++){
            double f=(double)i/steps;
            if(!clear(x+(tx-x)*f,z+(tz-z)*f,.035))return false;
        }
        return true;
    }
    RuinsRun(long seed,int day,int actor,int health,int[] equipment,List<Scavenge.Spot> loot){
        this.actor=actor;
        this.health=health;
        exposureIntervalMs=day<=21 ? 1000 : 3000;
        exposureDamage=day<=7 ? 2 : 1;
        duration=Math.clamp(Integer.getInteger("underground.expedition.seconds",60),1,600)*1000;
        for(int i=1;i<equipment.length;i++)if(equipment[i]!=0){
            if(gear!=0 || equipment[i]!=1 || !ItemRules.expeditionKit(i))
                throw new IllegalArgumentException("Choose one available expedition item");
            gear=i;
        }
        random=new Random(seed ^ (day*0x9E3779B97F4A7C15L));
        var items=new ArrayList<>(List.of(FOOD,WATER,MEDKIT));
        for(int i=random.nextInt(5)+3;i>0;i--)items.add(random.nextBoolean()?FOOD:WATER);
        var tools=new ArrayList<>(List.of(MASK,AXE,GUN,RADIO,LIGHT,MAP,SPRAY,RAT_CATCHER,SUITCASE,HANDBOOK,BOARD,CARDS));
        Collections.shuffle(tools,random);
        items.addAll(tools.subList(0,4+random.nextInt(4)));
        Collections.shuffle(items,random);
        int enemies=4+day/7;
        // Leave an approach to the hatch clear. Space pickups apart even in narrow rooms.
        for(int attempt=0;attempt<10000 && pack.size()<enemies;attempt++){
            int cell=FLOOR[random.nextInt(FLOOR.length)];
            double x=x(cell),z=z(cell);
            if(Math.hypot(x-16,z-6.5)<(loot.size()<items.size()?2:4))continue;
            if(loot.stream().anyMatch(p->Math.hypot(x-p.x(),z-p.z())<1.35))continue;
            if(loot.size()<items.size()){
                int id=day*1000+loot.size()+1;
                if(loot.size()<3)crates.add(id);
                loot.add(new Scavenge.Spot(id,items.get(loot.size()),x,.055,z));
            }else if(pack.stream().noneMatch(p->Math.hypot(x-p.x,z-p.z)<2))
                pack.add(new Creature(pack.size(),x,z));
        }
        // A searchable cache beside the storeroom shelving. Pick the closest
        // reachable floor point with room, independently of the loose pickups.
        int storage=-1;
        double best=Double.MAX_VALUE;
        for(int cell:FLOOR){
            double x=x(cell),z=z(cell);
            if(x<13 || z<8.6)continue;
            double d=Math.hypot(x-16,z-9.7);
            if(d<best && loot.stream().noneMatch(p->Math.hypot(x-p.x(),z-p.z())<.65)){
                best=d;
                storage=cell;
            }
        }
        if(storage>=0){
            int id=day*1000+99;
            crates.add(id);
            loot.add(new Scavenge.Spot(id,random.nextBoolean()?WATER:FOOD,x(storage),.05,z(storage)));
        }
    }
    boolean open(int id){return crates.remove(Integer.valueOf(id));}
    int resultHealth(){return health;}
    boolean dead(){return health<=0;}
    boolean worn(){return uses>=3 && (gear==AXE || gear==GUN);}
    int elapsed(){return elapsed;}
    Scavenge.Mission view(){
        var enemies=pack.stream().map(c->new Scavenge.Enemy(c.id,c.x,c.z,c.yaw,c.mode)).toList();
        return new Scavenge.Mission(actor,health,gear,List.copyOf(crates),enemies,uses);
    }
    void tick(int ms,double x,double z){
        int last=elapsed;
        elapsed+=ms;
        // For in-flight saves from the previous balance, recover the day range from the old interval.
        int interval=exposureIntervalMs==3000 ? 3000 : 1000;
        int damage=exposureDamage==0 ? (exposureIntervalMs<=1000 ? 2 : 1) : exposureDamage;
        if(gear==MASK && damage==1) interval=(int)Math.round(interval/(1-MASK_REDUCTION));
        else damage=environmentalDamage(damage,gear==MASK);
        int loss=(elapsed/interval-last/interval)*damage;
        if(loss>0){
            health=Math.max(0,health-loss);
            if(dead())return;
        }
        if(elapsed/50==last/50)return;
        if(elapsed>=nextSmoke)for(var fire:FIRES){
            if(Math.hypot(x-fire[0],z-fire[1])<1.24){
                health=Math.max(0,health-environmentalDamage(2,gear==MASK));
                nextSmoke=elapsed+1200;
                break;
            }
        }
        for(var c:pack){
            double distance=Math.hypot(c.x-x,c.z-z);
            boolean retreat=c.mode.equals("Retreat") && elapsed<c.until;
            boolean chase=distance<(gear==LIGHT?2.3:3.6) && visible(c.x,c.z,x,z);
            if(!retreat && chase){
                c.yaw=Math.atan2(x-c.x,z-c.z);
                c.mode=distance<.74?"Attack":"Chase";
                if(distance<.74){
                    if(elapsed>=nextHit){
                        health=Math.max(0,health-attackDamage(c.id%2==0 ? "RAT" : "ROACH"));
                        nextHit=elapsed+1100;
                        flee(c,x,z);
                    }
                    continue;
                }
            }else if(!retreat && (elapsed>=c.until || c.mode.equals("Chase") || c.mode.equals("Attack"))){
                c.mode=random.nextInt(4)==0?"Idle":"Patrol";
                c.yaw=random.nextDouble()*Math.PI*2;
                c.until=elapsed+500+random.nextInt(1700);
            }
            double speed=switch(c.mode){case "Retreat"->2.25;case "Chase"->1.52;case "Idle"->0;default->.56;};
            double nx=c.x+Math.sin(c.yaw)*speed*.05,nz=c.z+Math.cos(c.yaw)*speed*.05;
            if(clear(nx,nz,.21) && Math.hypot(nx-16.42,nz-6.43)>1.26){c.x=nx;c.z=nz;}
            else c.yaw+=1.9;
        }
    }
    private void flee(Creature c,double x,double z){
        c.yaw=Math.atan2(c.x-x,c.z-z);
        c.mode="Retreat";
        c.until=elapsed+1150;
    }
    String use(double x,double z,CarryBag bag,List<Scavenge.Spot> loot){
        if(elapsed<nextUse)return null;
        nextUse=elapsed+450;
        if(gear==MEDKIT && health<100 && bag.consume(MEDKIT)){
            health=Math.min(100,health+35);
            gear=0;uses++;
            return "Wounds dressed";
        }
        if(gear==MAP && !loot.isEmpty()){
            var p=loot.stream().min(Comparator.comparingDouble(a->Math.hypot(x-a.x(),z-a.z()))).orElseThrow();
            return "Supplies "+(Math.abs(p.x()-x)>Math.abs(p.z()-z)?p.x()>x?"→":"←":p.z()>z?"↓":"↑");
        }
        double reach=gear==GUN?4.8:gear==AXE?1.85:gear==RADIO?3.5:1.25;
        Creature target=null;
        for(var c:pack){
            double d=Math.hypot(x-c.x,z-c.z);
            if(d<reach && visible(x,z,c.x,c.z)){target=c;reach=d;}
        }
        uses++;
        if(target==null)return gear==MASK?"Mask filters smoke":gear==LIGHT?"Light keeps pests back":"Nothing in reach";
        if(gear==RADIO){
            for(var c:pack)if(Math.hypot(x-c.x,z-c.z)<3.5)flee(c,x,z);
            return "Static scattered the swarm";
        }
        target.hp-=gear==GUN || gear==AXE?2:1;
        if(target.hp<=0){pack.remove(target);return "Creature driven off";}
        flee(target,x,z);
        return "Back off!";
    }
}
