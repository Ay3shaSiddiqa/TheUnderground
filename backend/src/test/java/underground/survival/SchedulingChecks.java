package underground.survival;

import java.io.*;
import java.util.*;
import static underground.survival.SurvivalGame.*;

/** Dependency-free integration and balance checks. Run with JDK 21. */
public final class SchedulingChecks {
    private static final int QUIET = Integer.getInteger("quiet", Chances.DEFAULT.quiet());
    private static final Map<String,Integer> deaths=new TreeMap<>(), strategies=new TreeMap<>();
    private static int repeated, foodUsed, waterUsed, survived, acceptedRadio, acceptedSignal;
    private static final int RUNS = 500;
    private static final int[] counts = new int[3], pressure = new int[4], draws = new int[4];
    private static final Set<String> sequences = new HashSet<>();
    private static final Map<String,Integer> endings = new TreeMap<>();
    private static final Map<Integer,Integer> appearances = new TreeMap<>();
    private static int quiet, days, forced, chains, duplicates;
    private static void check(boolean ok, String message) {
        if (!ok) throw new AssertionError(message);
    }

    private static SurvivalGame roundTrip(SurvivalGame game) throws Exception {
        var bytes = new ByteArrayOutputStream();
        try (var out = new ObjectOutputStream(bytes)) { out.writeObject(game.save()); }
        try (var in = new ObjectInputStream(new ByteArrayInputStream(bytes.toByteArray()))) {
            var restored = new SurvivalGame((Save) in.readObject());
            check(restored.save().equals(game.save()), "Save mismatch");
            return restored;
        }
    }

    private static void verify(Save before, Incident incident) {
        int day = incident.day(), id = incident.id();
        var rule = EventCatalog.find(id);
        var history = before.schedule().history();
        var here = before.survivors().stream().filter(s -> s.alive() && !s.away()).toList();
        check(day >= rule.from() && day <= rule.until(), "Outside window " + id);
        check(history.stream().filter(e -> e.id() == id && (e.day() == day || !rule.repeatable())).count()==1, "Repeated " + id);
        int cooldown = incident.groupReady() - day;
        switch (id) {
            case 1, 2 -> check(cooldown >= 5 && cooldown <= 8, "Pest cooldown");
            case 10, 26 -> check(cooldown >= 6 && cooldown <= 10, "Trader cooldown");
            case 36, 7, 8, 18, 25, 13, 14, 23, 27, 35 ->
                    check(cooldown >= 3 && cooldown <= 5, "Radio or recreation cooldown");
        }
        if (id == 8) check(incident.ready()-day >= 4 && incident.ready()-day <= 6,"Argument cooldown");
        if (id == 7 || id == 18 || id == 25) {
            check(here.size() >= 2 && before.items().get(rule.yes().required()-1).quantity()>0, "Invalid game");
        }
        if (id==36) check(here.stream().filter(s -> (s.id()==2 || s.id()==3) && !s.sick() && !s.injured()
                && s.health()>=75 && s.thirst()<50 && s.hunger()<60).count()==2, "Invalid match");
        if (id == 4) check(before.items().get(1).quantity()>0,"Missing water");
        if (id == 13 || id == 14) check(before.items().get(6).quantity()>0,"Missing radio");
        if (id == 8) check(here.size()>=2,"Solo argument");
        if (id == 5 || id == 34) check(here.stream().anyMatch(SurvivorView::sick), "No patient");
        if (id == 23) check(before.returnDay()>0 && day>before.returnDay(), "No overdue trip");
        if (id == 25) check(here.stream().anyMatch(s->s.morale()<35),"No distress");
        if (incident.forced() && id != 27 && id != 30) {
            check(history.stream().anyMatch(e -> {
                if (e.day() >= day || e.choice()<0) return false;
                var outcome = new DecisionTree(EventCatalog.find(e.id())).choose(e.choice());
                return outcome.delayedId()==id && day>=e.day()+outcome.delay();
            }), "Orphaned chain " + id);
            chains++;
        }
        if (!incident.forced()) {
            int phase = EventScheduler.phase(day);
            draws[phase]++;
            if (Set.of(1,2,4,5,8,12,13,20,21,25).contains(id)) pressure[phase]++;
            for (var prev:history) {
                if (prev.day()==day && prev.id()==id) break;
                if (prev.id()==id) check(day >= prev.ready(), "Cooldown " + id);
                for (var family : List.of(Set.of(7,8,18,25,36), Set.of(13,14,23,27,35), Set.of(10,26)))
                    if (family.contains(id) && family.contains(prev.id()))
                        check(day >= prev.groupReady(), "Group cooldown " + id);
            }
        }
        appearances.merge(id,1,Integer::sum);
    }

    private static void simulate(int run) throws Exception {
        var random = new SplittableRandom(10000L + run);
        var game = new SurvivalGame(random.nextLong(), new Chances(QUIET,95-QUIET,5));
        var seen=new HashSet<Integer>();
        if(run%5==1) {
            int[] stock=new int[16];
            stock[1]=8; stock[2]=10;
            game.arrive(new int[]{1,2,3,4},stock);
        } else {
            // Simulation fixture only. Live campaigns start with zero stock.
            game.arrive(new int[]{1,2,3,4},new int[]{0,8,10,2,1,0,1,1,1,1,1,1,1,1,1,1});
        }
        var sequence = new StringBuilder();
        while (game.ending()==null) {
            int day = game.day();
            var before = game.save();
            var events = game.events();
            check(day<=30 && events.size()<=2 && (day!=1 || events.isEmpty()), "Invalid day");
            if(day==15 || day==30) check(events.stream().anyMatch(e -> e.id()==(day==15?27:30)),"Missing story");
            if(day>1) {
                days++;
                if(events.isEmpty()) quiet++;
                if(events.stream().noneMatch(Incident::forced)) counts[events.size()]++;
                else forced++;
            }
            if (run<10) game=roundTrip(game);
            sequence.append('/');
            for(var incident : events) {
                int id=incident.id();
                verify(before,incident);
                if(!seen.add(id)) repeated++;
                sequence.append(id).append(',');
                var yes=EventCatalog.find(id).yes();
                var items=game.save().items();
                boolean can=yes.required()==0 || items.get(yes.required()-1).condition().equals("AVAILABLE") && items.get(yes.required()-1).quantity()>=Math.max(1,yes.cost());
                int choice=can && random.nextInt(100)<(run%5==0 ? 35 : 80) ? 0:1;
                game.resolve(day,id,choice);
                if(choice==0 && id==14) acceptedRadio++;
                if(choice==0 && id==29) acceptedSignal++;
                var after=game.save();
                try { game.resolve(day,id,choice); throw new AssertionError("Duplicate accepted"); }
                catch(IllegalStateException expected) { duplicates++; }
                check(after.equals(game.save()),"Duplicate changed state");
                if(run<10) game=roundTrip(game);
                if(game.ending()!=null)break;
            }
            if(game.ending()!=null)break;
            // Five-day scavenging cycle. Some trips run late; no automatic replenishment.
            if(before.returnDay()>0 && day>=before.returnDay()+(run%3))
                game.returnFromTrip(Map.of(Item.FOOD,run%5==0 ? 5:6,Item.WATER,run%5==0 ? 7:9,Item.byId(5),day<6 ? run%2 : 0));
            var state=game.save();
            if(day%5==1 && day<=26 && state.returnDay()==0 && state.survivors().stream().filter(SurvivorView::alive).count()>1){
                for(var s:state.survivors())if(s.alive()&&!s.sick()&&!s.injured()&&s.health()>40&&s.hunger()<80&&s.thirst()<75){
                    game.depart(s.id(),day+2);
                    break;
                }
            }
            state=game.save();
            int food=state.items().get(0).quantity(),water=state.items().get(1).quantity();
            for(var s:state.survivors())if(s.alive()&&!s.away()){
                if(s.hunger()>=(run%5==0 ? 60:40) && food-->0) { game.ration(s.id(),Item.FOOD); foodUsed++; }
                if(s.thirst()>=25 && water-->0) { game.ration(s.id(),Item.WATER); waterUsed++; }
            }
            game.finishDay(day);
        }
        check(game.day()==30 || game.ending().equals("DECEASED"),"Premature ending");
        survived+=game.day();
        for(var s:game.save().survivors()) if(!s.alive()) deaths.merge(s.cause(),1,Integer::sum);
        strategies.merge((run%5==0?"risk":run%5==1?"minimal":"regular")+"/"+game.ending(),1,Integer::sum);
        sequences.add(sequence.toString());
        endings.merge(game.ending(),1,Integer::sum);
    }

    public static void main(String[] args) throws Exception {
        var a=new SurvivalGame(43, new Chances(0,0,100));
        a.finishDay(1);
        check(a.events().size()==2,"Double draw");
        var b=roundTrip(a);
        for(var e:a.events()){a.resolve(2,e.id(),1);b.resolve(2,e.id(),1);}
        a.finishDay(2); b.finishDay(2);
        check(a.save().equals(b.save()),"RNG continuation");
        var starved=new SurvivalGame(42,new Chances(100,0,0));
        while(starved.ending()==null)starved.finishDay(starved.day());
        check(starved.ending().equals("DECEASED"),"Death ending");
        for(int i=0;i<RUNS;i++)simulate(i);
        int ordinary=Arrays.stream(counts).sum();
        System.out.printf("%d unique, %s; ordinary 0/1/2 %s of %d; quiet %d/%d; overrides %d; chains %d; duplicate attempts rejected %d%n",
                sequences.size(),endings,Arrays.toString(counts),ordinary,quiet,days,forced,chains,duplicates);
        System.out.println("Pressure: "+Arrays.toString(pressure)+" / "+Arrays.toString(draws));
        System.out.printf("Mean final day %.3f; incidents/day %.3f; repeated %d; rations food %d water %d; accepted 14/29 %d/%d%n",survived/(double)RUNS,duplicates/(double)days,repeated,foodUsed,waterUsed,acceptedRadio,acceptedSignal);
        System.out.println("Deaths "+deaths+" strategies "+strategies);
        System.out.println("Appearances: "+appearances);
        check(sequences.size()==RUNS && appearances.size()==EventCatalog.ALL.length,"Coverage");
        for(int i=0;i<3;i++)check(Math.abs(counts[i]/(double)ordinary-new double[]{QUIET/100.,(95-QUIET)/100.,.05}[i])<.025,"Frequency");
        for(int i=1;i<4;i++)check(pressure[i]/(double)draws[i]>pressure[i-1]/(double)draws[i-1],"Pressure curve");
    }
}
