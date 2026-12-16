package underground.survival;

import java.io.Serializable;
import underground.explore.Exploration;
import underground.explore.ItemRules;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

/** One authoritative run. Save after each command; reads never draw random numbers. */
public final class SurvivalGame {
    public record Chances(int quiet, int single, int doubleDay) implements Serializable {
        public static final Chances DEFAULT = new Chances(35, 60, 5);
        public Chances {
            if (quiet < 0 || single < 0 || doubleDay < 0 || (long) quiet + single + doubleDay != 100)
                throw new IllegalArgumentException("Expected percentages summing to 100");
        }
    }
    public record Animation(int id, String name) implements Serializable {}
    public record Incident(int day, int id, int choice, boolean forced, int groupReady, int ready)
            implements Serializable {}
    public record ExpeditionTicket(int survivorId, int health, List<Integer> equipment) implements Serializable {}
    public record ReturnData(int health, boolean safe, boolean timedOut, List<Integer> supplies) implements Serializable {}
    public record Save(long seed, EventScheduler.State schedule, List<SurvivorView> survivors,
                       List<ItemView> items, List<Animation> animations, int returnDay, String ending,
                       ExpeditionTicket ticket, ReturnData delayed, int completedDays, boolean arrived)
            implements Serializable {}

    private final long seed;
    private final EventScheduler scheduler;
    private final Roster roster = new Roster();
    private final Inventory inventory = new Inventory();
    private final AnimationQueue animations = new AnimationQueue();
    private int day = 1;
    private int returnDay;
    private ExpeditionTicket ticket;
    private ReturnData delayed;
    private int completedDays;
    private String ending;
    private boolean arrived;

    public SurvivalGame() { this(ThreadLocalRandom.current().nextLong(), Chances.DEFAULT); }

    public SurvivalGame(long seed, Chances chances) {
        this.seed = seed;
        scheduler = new EventScheduler(new SplittableRandom(seed).nextLong(), Objects.requireNonNull(chances));
        int id = 0;
        for (String name : List.of("Ahsan", "Hamza", "Riya", "Areeba"))
            roster.add(new Survivor(++id, name, "Survivor"));
        scheduler.generate(day, inventory, roster, false);
    }

    public SurvivalGame(Save save) {
        seed = save.seed();
        scheduler = new EventScheduler(save.schedule());
        day = save.schedule().day();
        returnDay = save.returnDay();
        ending = save.ending();
        arrived = save.arrived();
        ticket = save.ticket();
        delayed = save.delayed();
        completedDays = Math.max(day-1, save.completedDays());
        for (var s : save.survivors()) roster.add(Survivor.from(s));
        inventory.restore(save.items().toArray(ItemView[]::new));
        animations.restore(save.animations().toArray(Animation[]::new));
    }

    public synchronized Save save() {
        return new Save(seed, scheduler.save(), List.of(roster.views()), List.of(inventory.views()),
                List.of(animations.view()), returnDay, ending, ticket, delayed, completedDays, arrived);
    }

    public synchronized int day() { return day; }
    public synchronized String ending() { return ending; }
    public synchronized List<Incident> events() { return scheduler.today(); }

    int completedDays() { return completedDays; }
    int[] inventoryTraversal(String order) { return inventory.traverse(order); }
    public String outcome() {
        if ("DECEASED".equals(ending)) return "EXTINCTION";
        if (ending == null || "FORGOTTEN".equals(ending)) return ending;
        return switch (roster.active().length) {
            case 4 -> "PERFECT_SURVIVAL";
            case 1 -> "LAST_SURVIVOR";
            default -> ending;
        };
    }

    private boolean present(int id) {
        for (var s : roster.active()) if (s.id == id && !s.away) return true;
        return false;
    }

    private void checkDay(int expected) {
        if (day != expected || ending != null) throw new IllegalStateException("Run closed or stale day");
    }

    public synchronized void ration(int survivorId, Item item) {
        checkDay(day);
        var s = roster.find(survivorId);
        if (s.away || (item != Item.FOOD && item != Item.WATER)
                || (item == Item.FOOD ? s.fed : s.watered)) throw new IllegalArgumentException("Invalid ration");
        inventory.take(item.id, 1);
        if (item == Item.FOOD) s.fed = true;
        else s.watered = true;
    }

    // Commands used by the local session adapter. Validate before changing stock.
    public void arrive(int[] rescued, int[] deposited) {
        checkDay(1);
        if (arrived) throw new IllegalStateException("Already arrived");
        deposited = ItemRules.quantities(deposited);
        if (rescued == null) throw new IllegalArgumentException("Missing rescued IDs");
        boolean[] included = new boolean[5];
        for (int id : rescued) {
            if (id < 1 || id > 4 || included[id]) throw new IllegalArgumentException("Invalid survivor ID");
            included[id] = true;
        }
        arrived = true;
        for (Item item : Item.values()) {
            inventory.take(item.id, inventory.qty(item.id));
            inventory.add(item.id, deposited[item.id]);
        }
        for (var s : roster.active())
            if (!included[s.id]) s.die(1, "the blast");
        roster.removeDead();
        if (roster.active().length == 0) ending = "DECEASED";
    }

    void toggle(int id, Item item) {
        checkDay(day);
        var s = roster.find(id);
        if (s.away || (item != Item.FOOD && item != Item.WATER)) throw new IllegalArgumentException("Invalid ration");
        if (!(item == Item.FOOD ? s.fed : s.watered)) { ration(id, item); return; }
        inventory.add(item.id, 1);
        if (item == Item.FOOD) s.fed = false;
        else s.watered = false;
    }

    public void treat(int id) {
        checkDay(day);
        var s = roster.find(id);
        if (s.away || !(s.sick || s.injured || s.health < 100)) throw new IllegalArgumentException("Treatment unavailable");
        if (scheduler.patient()==id && events().stream().anyMatch(e -> e.choice()<0 && (e.id()==5 || e.id()==34))) {
            if (scheduler.next()!=5 && scheduler.next()!=34)
                throw new IllegalStateException("Resolve the preceding incident first");
            resolve(day, scheduler.next(), 0);
        } else {
            inventory.take(Item.MEDKIT.id, 1);
            s.health = Survivor.clamp(s.health + (present(2) ? 50 : 40));
        }
        s.sick = s.injured = false;
    }

    void afterTrip(int id,boolean fatigued,int wornItem) {
        roster.find(id).fatigued=fatigued;
        if(wornItem!=0)inventory.damage(wornItem);
    }

    public ExpeditionTicket beginExpedition(int id, int[] gear) {
        gear = ItemRules.quantities(gear);
        checkDay(day);
        var s = roster.find(id);
        if (s.away || s.sick || s.injured || EventScheduler.exhausted(s) || returnDay != 0 || day>=30)
            throw new IllegalArgumentException("Explorer unavailable");
        if(Arrays.stream(gear).sum()>1)throw new IllegalArgumentException("Choose one expedition item");
        int slots = 0;
        for (int i=1;i<=15;i++) if (gear[i]!=0) {
            if (gear[i]!=1 || !ItemRules.expeditionKit(i) || !inventory.usable(i)) throw new IllegalArgumentException("Equipment unavailable");
            slots += Item.byId(i).slots;
        }
        if (slots > (gear[13]==1 ? 8:4)) throw new IllegalArgumentException("Bag full");
        for (int i=1;i<=15;i++) if (gear[i]>0) inventory.take(i,1);
        s.away = true;
        returnDay = day;
        ticket = new ExpeditionTicket(id, s.health, Arrays.stream(gear).boxed().toList());
        return ticket;
    }

    // Live explorations settle at the hatch. The lab simulation can schedule
    // the same validated result for a later day without a second inventory.
    public void finishExpedition(Exploration.Result result, boolean defer) {
        checkDay(day);
        var s = roster.find(result.survivorId());
        if (!s.away || returnDay != day || delayed != null || (ticket != null && ticket.survivorId()!=s.id))
            throw new IllegalStateException("No matching expedition");
        if (result.health()<0 || result.health()>100 || (result.safe() && result.health()==0))
            throw new IllegalArgumentException("Invalid returning health");
        int[] gear = ItemRules.quantities(result.equipment());
        int[] supplies = ItemRules.quantities(result.loot());
        for (int i=1; i<=15; i++) {
            // Older in-flight saves predate tickets and contain trusted server-generated equipment.
            if (ticket != null && gear[i] > ticket.equipment().get(i))
                throw new IllegalArgumentException("Invalid returned equipment");
            supplies[i] += gear[i];
        }
        delayed = new ReturnData(result.health(),result.safe(),result.timedOut(),Arrays.stream(supplies).boxed().toList());
        ticket = null;
        if (defer) returnDay = Math.min(30, day + 2 + new DeterministicRandom(seed ^ day).nextInt(4));
        else applyReturn(false);
    }

    private void applyReturn(boolean deferred) {
        var s = Arrays.stream(roster.active()).filter(v -> v.away).findFirst().orElseThrow();
        var result = delayed;
        delayed = null;
        returnDay = 0;
        s.away = false;
        if (result.safe()) {
            s.injured = result.health() < s.health;
            s.health = result.health();
            for (int i=1;i<=15;i++) inventory.add(i,result.supplies().get(i));
        } else if (deferred && result.timedOut() && result.health()>25) {
            s.health = result.health()-25;
            s.injured = true;
        } else {
            s.die(day, result.health()<=0 ? "expedition injuries" : "missing the return window");
            roster.removeDead();
            if (roster.active().length==0) ending="DECEASED";
        }
    }

    public synchronized void depart(int survivorId, int expectedReturn) {
        checkDay(day);
        var s = roster.find(survivorId);
        if (returnDay != 0 || expectedReturn <= day || s.sick || s.injured || EventScheduler.exhausted(s)
                || scheduler.next() != 0 || roster.active().length < 2)
            throw new IllegalStateException("Cannot depart");
        s.away = true;
        returnDay = expectedReturn;
    }

    public synchronized void returnFromTrip(Map<Item,Integer> haul) {
        checkDay(day);
        var s = Arrays.stream(roster.active()).filter(v -> v.away).findFirst().orElseThrow();
        if (ticket!=null || delayed!=null) throw new IllegalStateException("Expedition already managed");
        for (var e : haul.entrySet())
            if (e.getValue() < 0 || e.getValue() > Integer.MAX_VALUE - inventory.qty(e.getKey().id))
                throw new IllegalArgumentException("Invalid haul");
        haul.forEach((item, count) -> inventory.add(item.id, count));
        s.away = false;
        returnDay = 0;
    }

    private void change(Item item, int delta) {
        if (delta < 0) inventory.lose(item.id, -delta);
        else inventory.add(item.id, delta);
    }

    public synchronized void resolve(int expectedDay, int eventId, int choice) {
        checkDay(expectedDay);
        if (eventId <= 0 || scheduler.next() != eventId) throw new IllegalStateException("Not pending");
        var outcome = new DecisionTree(EventCatalog.find(eventId)).choose(choice);
        int item = outcome.required();
        if (item != 0) {
            if (!inventory.usable(item)) throw new IllegalArgumentException("Unavailable item");
            inventory.take(item, outcome.cost());
        }
        change(Item.FOOD, outcome.food());
        change(Item.WATER, outcome.water());
        if (eventId == 26 && choice == 0) inventory.add(Item.MEDKIT.id, 1);
        int moraleBonus = outcome.morale()>0 && present(4) ? 2 : 0;
        boolean tripped = false;
        for (var s : roster.active()) {
            if (s.away || (eventId==6 && tripped)) continue;
            tripped = true;
            s.morale = Survivor.clamp(s.morale + outcome.morale() + moraleBonus);
            if (eventId == 5 || eventId == 34) {
                if (s.id != scheduler.patient()) continue;
                if (choice == 0) s.sick = false;
            }
            s.hurt(-outcome.health());
            if (!s.alive) s.die(day, switch(eventId) {
                case 5,34 -> "illness";
                case 6 -> "an untreated injury";
                case 4 -> "contaminated water";
                default -> "ventilation failure";
            });
            if (eventId == 6 && choice == 1 && s.alive) s.injured = true;
        }
        if (eventId==25 && choice==1) {
            for (var s : roster.active()) if (s.alive && !s.away && s.morale<15) {
                s.die(day, "leaving the shelter");
                break;
            }
        }
        if (eventId==13 || eventId==20) {
            int target = eventId==13 ? 7 : Arrays.stream(inventory.views())
                    .filter(v -> !v.consumable() && v.quantity()>0)
                    .sorted(Comparator.comparing(v -> !inventory.damaged(v.id())))
                    .mapToInt(ItemView::id).findFirst().orElse(0);
            if (target>0) {
                if (choice==0) inventory.repair(target);
                else inventory.damage(target);
            }
        }
        scheduler.resolve(choice, outcome);
        animations.offer(new Animation(day * 100 + eventId, outcome.animation()));
        roster.removeDead();
        if (roster.active().length == 0) ending = "DECEASED";
    }

    public synchronized void finishDay(int expectedDay) { finishDay(expectedDay, 0); }

    void finishDay(int expectedDay, int watch) {
        checkDay(expectedDay);
        if (scheduler.next() != 0) throw new IllegalStateException("Unresolved decisions");
        if (ticket != null) throw new IllegalStateException("Active expedition");
        completedDays++;
        for (var s : roster.active()) {
            if (s.id==watch && !s.away) s.morale=Survivor.clamp(s.morale+1);
            s.daily(day);
        }
        roster.removeDead();
        if (roster.active().length == 0) ending = "DECEASED";
        else if (day == 30) {
            ending = scheduler.accepted(29) ? "MILITARY_RESCUE"
                    : scheduler.accepted(22) ? "NEIGHBOUR_RESCUE" : "FORGOTTEN";
        } else {
            day++;
            if (delayed != null && returnDay <= day) applyReturn(true);
            if (ending == null) scheduler.generate(day, inventory, roster, returnDay > 0 && day > returnDay);
        }
    }
}
