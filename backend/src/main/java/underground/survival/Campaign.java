package underground.survival;

import underground.explore.*;
import java.io.Serializable;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

/** All commands run inside a single session transaction. A failed request is discarded. */
public final class Campaign implements Serializable {
    private static final long serialVersionUID = -858724109720063245L;
    private Scavenge opening;
    private SurvivalGame.Save save;
    private World ruins;
    private Exploration trip;
    private long tickTime;
    private int lastTrip, duty, watchId;
    private int initialRescued, tripsStarted, tripsReturned, tripsLost, suppliesRecovered;

    public record Statistics(int daysCompleted, int eventsResolved, int tripsStarted, int tripsReturned,
                             int tripsLost, int suppliesRecovered, int initialRescued, String outcome) {}
    public record Diagnostics(int[] traversal, SurvivorView[] byHealth, ItemView[] byScarcity,
                              Statistics statistics, List<SurvivalGame.Animation> animations) {}

    public Diagnostics diagnostics(String order) {
        if (save == null || opening != null || trip != null) throw new IllegalStateException("Bunker only");
        if (!Set.of("IN","PRE","POST").contains(order)) throw new IllegalArgumentException("Traversal order");
        var game = new SurvivalGame(save);
        int resolved = (int) save.schedule().history().stream().filter(e -> e.choice() >= 0).count();
        var stats = new Statistics(game.completedDays(), resolved, tripsStarted, tripsReturned,
                tripsLost, suppliesRecovered, initialRescued, game.outcome());
        return new Diagnostics(game.inventoryTraversal(order), SearchSort.byHealth(save.survivors().toArray(SurvivorView[]::new)),
                SearchSort.scarcity(save.items().toArray(ItemView[]::new)), stats, save.animations());
    }
    private String[] log = {};
    private String report = "";
    private int[] recovered = new int[16];
    private int[] changes = new int[16];
    // Old saves have no per-incident breakdown. Keep their aggregate intact.
    private int[][] incidentChanges;
    private boolean paused;
    long revision;

    // Earlier saves store names in both the roster and free-text journal entries.
    @java.io.Serial
    private Object readResolve() {
        if (save == null) return this;
        boolean renamed = false;
        for (var person : save.survivors()) {
            String current = SurvivalGame.NAMES.get(person.id()-1);
            String old = person.name();
            if (current.equals(old)) continue;
            renamed = true;
            report = report.replace(old, current);
            for (int i=0; i<log.length; i++) log[i] = log[i].replace(old, current);
        }
        if (renamed) save = new SurvivalGame(save).save();
        return this;
    }

    private void record(String text) {
        var journal = new Journal();
        journal.restore(log);
        journal.push("Day " + save.schedule().day() + " · " + text);
        log = journal.view();
    }

    private void watch() {
        var roster = new Roster();
        for (var s : save.survivors()) roster.add(Survivor.from(s));
        var ring = new DutyRing();
        ring.rebuild(roster.active(), duty);
        int id = ring.take(roster);
        watchId = id;
        duty = ring.nextId();
        if (id>0) record(roster.find(id).name + " took the first watch.");
    }

    // Both the interactive opening and the grid regression fixture settle here.
    private void arrive(int[] rescued, int[] deposits, World destroyed) {
        var game = new SurvivalGame(save);
        game.arrive(rescued, deposits);
        ruins = destroyed;
        save = game.save();
        changes = deposits.clone();
        initialRescued = rescued.length;
        suppliesRecovered = Arrays.stream(deposits).sum();
        record("The hatch slammed shut. Survivors inside: " + initialRescued + ".");
        watch();
    }

    private void settle() {
        var result = opening!=null ? opening.result() : trip.result();
        if (ruins == null) {
            arrive(result.rescued(), result.loot(), World.destroyed(trip.world(), save.seed()));
        } else {
            var game = new SurvivalGame(save);
            int wear = opening!=null && opening.worn() ? opening.view().mission().gear() : 0;
            boolean fatigued = opening!=null && opening.fatigued();
            game.finishExpedition(result, false);
            if(result.safe())game.afterTrip(result.survivorId(), fatigued, wear);
            save = game.save();
            var s = save.survivors().get(result.survivorId()-1);
            report = s.name() + (s.alive() ? s.injured() ? " limped back through the hatch." :
                    " returned from the ruins." : " never came back. We left the stool empty.");
            if (opening!=null && !s.alive()) {
                report = s.name() + (result.timedOut() ? " missed the return window." : " was lost in the ruins.") + " Nothing came back.";
            }
            if (opening!=null && s.alive()) {
                report += " Health " + s.health() + "/100." + (fatigued?" Exhausted.":"")
                        + (wear!=0?" Equipment damaged.":"");
            }
            recovered = result.loot();
            if (s.alive()) tripsReturned++;
            else tripsLost++;
            suppliesRecovered += Arrays.stream(recovered).sum();
            for (int i=1;i<changes.length;i++) changes[i]+=recovered[i];
            record(report);
        }
        trip = null;
        opening = null;
    }

    private void tick(long now) {
        if (paused) return;
        if (opening!=null) {
            if (!opening.ready()) return;
            opening.advance(Math.max(0,now-tickTime));
            tickTime=Math.max(now,tickTime);
            if(opening.finished()){
                if(opening.expedition()){settle();return;}
                arrive(opening.rescuedIds(), opening.view().deposited(), opening.ruins(save.seed()));
                opening=null;
            }
            return;
        }
        if (trip == null) return;
        while (tickTime + 50 <= now && !trip.finished()) {
            tickTime += 50;
            trip.tick();
        }
        if (trip.finished()) settle();
    }

    private static int number(Map<String,String> args,String field) {
        return Integer.parseInt(args.get(field));
    }

    public void command(Map<String,String> args, long now) {
        String op = args.getOrDefault("op","state");
        if (!op.equals("state") && revision != Long.parseLong(args.get("revision")))
            throw new IllegalStateException("The register has changed. Refresh and try again.");
        boolean exploring = trip != null || opening!=null;
        tick(now);
        if (exploring && trip==null && opening==null) { revision++; return; }
        if (op.equals("state")) return;
        if (opening==null && op.equals("move") && (Math.abs((long)number(args,"x"))+Math.abs((long)number(args,"z"))>1))
            throw new IllegalArgumentException("Expected one direction");
        revision++;
        if (op.equals("new")) {
            var game = new SurvivalGame(args.containsKey("seed") ? Long.parseLong(args.get("seed"))
                    : Long.getLong("underground.seed",ThreadLocalRandom.current().nextLong()), SurvivalGame.Chances.DEFAULT);
            save = game.save();
            boolean grid="grid".equals(args.get("layout"));
            opening=grid?null:new Scavenge(save.seed());
            trip=grid?new Exploration(World.intact(save.seed()),true,1,100,new int[16]):null;
            ruins = null;
            log = new String[0];
            lastTrip = duty = 0;
            initialRescued = tripsStarted = tripsReturned = tripsLost = suppliesRecovered = 0;
            report = "";
            recovered = new int[16];
            changes = new int[16];
            incidentChanges = null;
            paused = false;
            tickTime = now;
            return;
        }
        if (save == null || save.ending()!=null) throw new IllegalStateException("No active campaign");
        if (op.equals("pause")) {
            paused = !paused;
            if(trip!=null) trip.clearInput();
            if(opening!=null)opening.suspend();
            tickTime=now;
            return;
        }
        if(paused) throw new IllegalStateException("Paused");
        if(opening!=null){
            if(op.equals("ready")){
                if(!opening.ready()){ opening.begin(); tickTime=now; }
                return;
            }
            if(!opening.ready())throw new IllegalStateException("House is loading");
            switch(op){
                case "move" -> opening.move(number(args,"x"),number(args,"z"),"1".equals(args.get("run")));
                case "take" -> opening.take(number(args,"id"));
                case "deposit" -> {
                    opening.deposit();
                    if(opening.finished())settle();
                }
                case "use" -> opening.use();
                default -> throw new IllegalArgumentException("Invalid scavenging action");
            }
            return;
        }
        if (trip!=null) {
            switch (op) {
                case "move" -> trip.input(number(args,"x"),number(args,"z"),(int)revision);
                case "take" -> {
                    if (args.containsKey("id")) trip.interact(number(args,"id"));
                    else trip.interact();
                }
                case "attack" -> trip.attack();
                case "drop" -> trip.drop(number(args,"id"));
                case "use" -> trip.use();
                case "select" -> trip.select(number(args,"id"));
                case "exit" -> trip.exit();
                default -> throw new IllegalArgumentException("Invalid exploration action");
            }
            if (trip.finished()) settle();
            return;
        }
        var game = new SurvivalGame(save);
        int day = game.day();
        switch (op) {
            case "ration" -> game.toggle(number(args,"id"), Item.byId(number(args,"item")));
            case "treat" -> {
                int id=number(args,"id");
                game.treat(id);
                record("Used a medkit for "+save.survivors().get(id-1).name()+".");
            }
            case "decide" -> {
                int id = number(args,"id"), choice = number(args,"choice");
                game.resolve(number(args,"day"),id,choice);
                record(EventCatalog.find(id).name()+" — "+new DecisionTree(EventCatalog.find(id)).choose(choice).label());
            }
            case "next" -> {
                long meals=save.survivors().stream().filter(SurvivorView::fed).count();
                long drinks=save.survivors().stream().filter(SurvivorView::watered).count();
                if(meals+drinks>0) record("Shared "+meals+" food and "+drinks+" water.");
                game.finishDay(number(args,"day"),watchId);
                save = game.save();
                report = "";
                changes = new int[16];
                incidentChanges = null;
                if(game.ending()==null) watch();
            }
            case "leave" -> {
                if (lastTrip==day) throw new IllegalStateException("One trip per day");
                int[] gear=new int[16];
                for (String id:args.getOrDefault("gear","").split(",")) {
                    if (!id.isBlank()) gear[Item.byId(Integer.parseInt(id)).id]++;
                }
                int id=number(args,"id");
                var ticket=game.beginExpedition(id,gear);
                tripsStarted++;
                ruins.advance(day);
                int health = ticket.health();
                if ("grid".equals(args.get("layout"))) trip=new Exploration(ruins,false,id,health,gear);
                else opening=new Scavenge(save.seed(),day,id,health,gear);
                lastTrip=day;
                tickTime=now;
            }
            default -> throw new IllegalArgumentException("Unknown command");
        }
        var after=game.save();
        if(op.equals("decide") || op.equals("treat")) {
            int[] delta = new int[16];
            for(var item:after.items()) {
                int id=item.id();
                delta[id]=item.quantity()-save.items().get(id-1).quantity();
                changes[id]+=delta[id];
            }
            // Treat can also resolve a pending illness.
            var before=save.schedule().history();
            for(int i=0;i<before.size();i++) {
                var event=before.get(i);
                if(event.choice()<0 && after.schedule().history().get(i).choice()>=0) {
                    if(incidentChanges==null) incidentChanges=new int[EventCatalog.ALL.length+1][];
                    incidentChanges[event.id()]=delta;
                }
            }
        }
        save=after;
    }

    public record Action(int item, int cost, boolean enabled, String animation) {}
    public record EventView(int id, int choice, String instance, int[] delta, List<Action> actions) {}
    private Action action(EventCatalog.Choice option) {
        int id=option.required();
        var item=id==0 ? null : save.items().get(id-1);
        boolean enabled=item==null || item.condition().equals("AVAILABLE") && item.quantity()>=option.cost();
        return new Action(id,option.cost(),enabled,option.animation());
    }
    private EventView incident(SurvivalGame.Incident event){
        var rule=EventCatalog.find(event.id());
        return new EventView(event.id(),event.choice(),event.day()+"-"+event.id(),
                incidentChanges==null?null:incidentChanges[event.id()], List.of(action(rule.yes()),action(rule.no())));
    }

    // Resolved incidents already persist in chronological order in every save.
    private boolean infested(int first, int followUp) {
        if(save==null)return false;
        var history=save.schedule().history();
        for(int i=history.size()-1;i>=0;i--) {
            var e=history.get(i);
            if((e.id()==first || e.id()==followUp) && e.choice()>=0)return e.choice()!=0;
        }
        return false;
    }

    public record View(long revision, boolean paused, int day, String ending, List<SurvivorView> people,
                List<ItemView> stock, List<EventView> events, Exploration.View trip, Scavenge.View opening,
                String[] log, int lastTrip, String report, int[] recovered, int[] changes, boolean roaches, boolean rats, int patient) {}
    public View view(){
        return new View(revision, paused,save==null?0:save.schedule().day(),save==null?null:save.ending(),
                save==null?List.of():save.survivors(),save==null || (opening!=null && !opening.expedition())?List.of():save.items(),
                save==null?List.of():save.schedule().history().stream().filter(e -> e.day()==save.schedule().day()).map(this::incident).toList(),trip==null?null:trip.view(),opening==null?null:opening.view(),
                log,lastTrip,report,recovered,changes,infested(1,32),infested(2,33),save==null?0:save.schedule().patient());
    }
}
