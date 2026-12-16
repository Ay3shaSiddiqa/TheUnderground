package underground.survival;

/** Public integration boundary. Calls are serialized by the server coordinator. */
public final class SurvivalGame {

    public record ChoiceView(int index, String label, int requiredItem, int cost, boolean enabled) {}

    public record EventView(int id, String name, String description, ChoiceView[] choices) {}

    public record Animation(long id, int survivorId, String clip) {}

    public record Stats(int daysCompleted, int eventsResolved, int tripsStarted,
                        int tripsReturned, int tripsLost, int suppliesRecovered,
                        int initialRescued) {}

    public record View(int day, String ending, SurvivorView[] survivors,
                       ItemView[] inventory, EventView event, String[] journal,
                       int dutyId, boolean expeditionPending, int returnDay,
                       Animation[] animations, Stats statistics) {}

    public record ExpeditionTicket(int survivorId, int health, int[] equipment) {}

    public record ReturnData(int survivorId, int health, int[] loot,
                             int[] equipment, boolean safe, boolean timedOut) {}

    public record Scheduled(int day, int eventId) {}

    public record Save(int day, String ending, long rngState,
                       SurvivorView[] survivors, ItemView[] inventory,
                       String[] journal, int nextDuty, int dutyId,
                       int[] pending, Scheduled[] scheduled, boolean[] completed,
                       boolean military, boolean neighbour, boolean started,
                       ExpeditionTicket ticket, ReturnData returnData,
                       int returnDay, long animationId, Animation[] animations,
                       Stats statistics) {}

    private final Roster roster = new Roster();
    private final DutyRing duties = new DutyRing();
    private final Inventory stock = new Inventory();

    private final Journal journal = new Journal();
    private final IntQueue events = new IntQueue();
    private final Schedule schedule = new Schedule();

    private final DeterministicRandom rng;
    private final boolean[] completed = new boolean[32];

    private int day = 1;
    private int dutyId;
    private int returnDay;

    private String ending = "NONE";

    private boolean military;
    private boolean neighbour;
    private boolean started;

    private ExpeditionTicket ticket;
    private ReturnData returnData;

    private long animationId;
    private final AnimationQueue animations = new AnimationQueue();

    private int daysCompleted;
    private int eventsResolved;
    private int tripsStarted;
    private int tripsReturned;
    private int tripsLost;
    private int suppliesRecovered;
    private int initialRescued;

    private Stats stats() {
        return new Stats(daysCompleted, eventsResolved, tripsStarted,
                tripsReturned, tripsLost, suppliesRecovered, initialRescued);
    }

    public SurvivalGame(long seed) {
        rng = new DeterministicRandom(seed);
    }

    private static void validateStock(int[] a) {
        if (a == null || a.length != 16 || a[0] != 0) {
            throw new IllegalArgumentException(
                    "Expected quantities[16], index 0 unused");
        }

        for (int n : a) {
            if (n < 0 || n > 999) {
                throw new IllegalArgumentException("Invalid quantity");
            }
        }
    }

    public void start(int[] supplies, int[] rescued) {
        if (started) {
            throw new IllegalStateException("Already started");
        }

        validateStock(supplies);

        if (rescued == null) {
            throw new IllegalArgumentException("Missing rescued IDs");
        }

        boolean[] included = new boolean[5];

        for (int id : rescued) {
            if (id < 1 || id > 4 || included[id]) {
                throw new IllegalArgumentException("Invalid survivor ID");
            }

            included[id] = true;
        }

        String[] names = {"Henry", "Eleanor", "Oliver", "Alice"};
        String[] roles = {"Father", "Mother", "Son", "Daughter"};

        for (int i = 1; i <= 4; i++) {
            Survivor s = new Survivor(i, names[i - 1], roles[i - 1]);

            if (!included[i]) {
                s.hurt(100);
            }

            roster.add(s);
        }

        for (int i = 1; i <= 15; i++) {
            stock.add(i, supplies[i]);
            suppliesRecovered += supplies[i];
        }

        initialRescued = rescued.length;
        started = true;

        schedule.add(15, 27);
        schedule.add(30, 30);

        duties.rebuild(roster.active(), 1);
        dutyId = duties.take(roster);

        log("The shelter door closes. Radiation outside remains dangerous.");

        checkExtinction();
    }

    private void running() {
        if (!started || !ending.equals("NONE")) {
            throw new IllegalStateException("Game not active");
        }
    }

    private Survivor home(int id) {
        Survivor s = roster.find(id);

        if (s.away) {
            throw new IllegalStateException("Survivor is away");
        }

        return s;
    }

    private void log(String s) {
        journal.push("Day " + day + ": " + s);
    }

    private void animate(int id, String clip) {
        if (clip.equals("NONE")) {
            return;
        }

        animations.offer(new Animation(++animationId, id, clip));
    }

    public void ration(int id, boolean food, boolean water) {
        running();

        Survivor s = home(id);

        if (food && s.fed || water && s.watered) {
            throw new IllegalStateException("Already rationed");
        }

        if (food && stock.qty(1) == 0 || water && stock.qty(2) == 0) {
            throw new IllegalStateException("Insufficient supplies");
        }

        if (food) {
            stock.take(1, 1);
            s.fed = true;
        }

        if (water) {
            stock.take(2, 1);
            s.watered = true;
        }

        log("Rations allocated to " + s.name);

        if (food) animate(id, "EATING");
        if (water) animate(id, "DRINKING");
    }

    public void medkit(int id) {
        running();

        Survivor s = home(id);
        stock.take(3, 1);

        boolean caregiver = false;

        for (Survivor p : roster.active()) {
            if (p.id == 2 && !p.away) {
                caregiver = true;
            }
        }

        s.health = Survivor.clamp(s.health + 40 + (caregiver ? 10 : 0));
        s.sick = false;
        s.injured = false;

        animate(id, "HEALING");
        log(s.name + " received treatment.");
    }

    private void addEvent(int id) {
        EventCatalog.Event e = EventCatalog.find(id);

        if (!e.repeatable() && completed[id]) {
            return;
        }

        for (int p : events.view()) {
            if (p == id) {
                return;
            }
        }

        events.offer(id);
    }

    private boolean enabled(EventCatalog.Choice c) {
        return c.required() == 0 ||
                stock.usable(c.required()) &&
                stock.qty(c.required()) >= c.cost();
    }

    private EventView eventView() {
        int id = events.peek();

        if (id == 0) {
            return null;
        }

        EventCatalog.Event e = EventCatalog.find(id);

        EventCatalog.Choice[] a = {e.yes(), e.no()};
        ChoiceView[] out = new ChoiceView[2];

        for (int i = 0; i < 2; i++) {
            out[i] = new ChoiceView(
                    i, a[i].label(), a[i].required(),
                    a[i].cost(), enabled(a[i]));
        }

        return new EventView(id, e.name(), e.description(), out);
    }

    public void resolve(int id, int index) {
        running();

        if (events.peek() != id) {
            throw new IllegalStateException("Event is no longer current");
        }

        EventCatalog.Event e = EventCatalog.find(id);
        EventCatalog.Choice c = new DecisionTree(e).choose(index);

        if (!enabled(c)) {
            throw new IllegalStateException("Required item unavailable");
        }

        if (c.cost() > 0) {
            stock.take(c.required(), c.cost());
        }

        change(1, c.food());
        change(2, c.water());

        Survivor[] people = roster.active();

        for (Survivor s : people) {
            if (!s.away) {
                int bonus = 0;

                for (Survivor p : people) {
                    if (p.id == 4 && !p.away && c.morale() > 0) {
                        bonus = 2;
                    }
                }

                s.morale = Survivor.clamp(s.morale + c.morale() + bonus);

                if (c.health() < 0) {
                    s.hurt(-c.health());
                } else {
                    s.health = Survivor.clamp(s.health + c.health());
                }
            }
        }

        if (index == 0) {
            if (id == 5) {
                for (Survivor s : people) {
                    if (!s.away) s.sick = false;
                }
            }

            if (id == 13) stock.repair(7);
            if (id == 26) stock.add(3, 1);
            if (id == 22) neighbour = true;
            if (id == 29) military = true;
        }

        if (id == 13 && index == 1) {
            stock.damage(7);
        }

        if (id == 20 && index == 1) {
            for (int k = 4; k <= 15; k++) {
                if (!Item.byId(k).consumable && stock.qty(k) > 0) {
                    stock.damage(k);
                    break;
                }
            }
        }

        if (id == 25 && index == 1) {
            for (Survivor s : people) {
                if (!s.away && s.morale < 15) {
                    s.hurt(100);
                    log(s.name + " abandoned the shelter.");
                    break;
                }
            }
        }

        if (c.delayedId() != 0 && day + c.delay() <= 30) {
            schedule.add(day + c.delay(), c.delayedId());
        }

        // The hostile chain uses its own return outcome rather than the low-morale event.
        if (id == 21 && index == 0) {
            log("The hostile group may return; stay alert.");
        }

        events.poll();
        completed[id] = true;
        eventsResolved++;

        log(e.name() + ": " + c.label());

        animate(0, id == 30 && !(military || neighbour)
                ? "SAD" : c.animation());

        cleanup();
    }

    private void change(int id, int delta) {
        if (delta >= 0) {
            stock.add(id, delta);
        } else {
            stock.lose(id, -delta);
        }
    }

    private void cleanup() {
        int next = duties.nextId();

        roster.removeDead();
        duties.rebuild(roster.active(), next);

        checkExtinction();
    }

    private void checkExtinction() {
        if (roster.active().length == 0 && started) {
            ending = "EXTINCTION";
        }
    }

    public ExpeditionTicket beginExpedition(int id, int[] equipment) {
        running();

        if (day < 4 || day > 28 || ticket != null ||
                returnData != null || events.peek() != 0) {
            throw new IllegalStateException("Expedition unavailable");
        }

        Survivor s = home(id);

        if (s.health < 30 || s.sick) {
            throw new IllegalStateException("Survivor not fit");
        }

        validateStock(equipment);

        int used = 0;

        for (int k = 1; k <= 15; k++) {
            int q = equipment[k];

            if (q == 0) continue;

            if (k != 3 && k != 4 && k != 5 && k != 6 &&
                    k != 8 && k != 11 && k != 12 && k != 13) {
                throw new IllegalArgumentException(
                        "Item cannot be equipped for expedition");
            }

            if (!stock.usable(k) || stock.qty(k) < q) {
                throw new IllegalStateException("Equipment unavailable");
            }

            if (!Item.byId(k).consumable && q > 1) {
                throw new IllegalArgumentException(
                        "One reusable item per type");
            }

            used += q * Item.byId(k).slots;
        }

        if (used > (equipment[13] > 0 ? 8 : 4)) {
            throw new IllegalArgumentException("Too many slots");
        }

        for (int k = 1; k <= 15; k++) {
            stock.take(k, equipment[k]);
        }

        s.away = true;
        tripsStarted++;

        ticket = new ExpeditionTicket(id, s.health, equipment.clone());

        log(s.name + " left on expedition.");

        return ticket;
    }

    public void finishExpedition(ReturnData result) {
        running();

        if (ticket == null || ticket.survivorId() != result.survivorId()) {
            throw new IllegalStateException("No matching expedition");
        }

        validateStock(result.loot());
        validateStock(result.equipment());

        if (result.health() < 0 || result.health() > 100) {
            throw new IllegalArgumentException("Invalid health");
        }

        for (int i = 1; i <= 15; i++) {
            if (result.equipment()[i] > ticket.equipment()[i]) {
                throw new IllegalArgumentException("Invalid returned equipment");
            }
        }

        returnData = new ReturnData(
                result.survivorId(),
                result.health(),
                result.loot().clone(),
                result.equipment().clone(),
                result.safe(),
                result.timedOut()
        );

        ticket = null;

        returnDay = Math.min(30, day + 2 + rng.nextInt(4));

        schedule.add(returnDay, -1);

        log("Expedition outcome due on day " + returnDay + ".");
    }

    private void applyReturn() {
        if (returnData == null) return;

        Survivor s = roster.find(returnData.survivorId());

        s.away = false;
        s.health = returnData.health();

        if (!returnData.safe()) {
            s.hurt(returnData.timedOut() ? 25 : 100);
        }

        if (s.health == 0) {
            s.hurt(0);
        }

        if (s.alive && returnData.safe()) {
            for (int k = 1; k <= 15; k++) {
                stock.add(k, returnData.loot()[k]);
                stock.add(k, returnData.equipment()[k]);

                suppliesRecovered += returnData.loot()[k];
            }

            tripsReturned++;

            log(s.name + " returned with supplies.");
        } else {
            if (s.alive) {
                s.injured = true;
                tripsReturned++;
            } else {
                tripsLost++;
            }

            log(s.name + (s.alive
                    ? " returned injured without supplies."
                    : " did not return."));
        }

        returnData = null;
        returnDay = 0;

        cleanup();
    }

    private void beginDay() {
        Schedule.Entry due;

        while ((due = schedule.pollDue(day)) != null) {
            if (due.eventId() == -1) {
                applyReturn();
            } else {
                addEvent(due.eventId());
            }
        }

        if (!ending.equals("NONE")) return;

        Survivor[] people = roster.active();

        if (day >= 3 && rng.nextInt(100) < 18) {
            for (Survivor s : people) {
                if (!s.away && !s.sick) {
                    s.sick = true;
                    addEvent(5);
                    break;
                }
            }
        }

        if (day >= 10) {
            for (Survivor s : people) {
                if (!s.away && s.morale < 30) {
                    addEvent(25);
                    break;
                }
            }
        }

        if (returnData != null && day >= 6 && rng.nextInt(100) < 12) {
            addEvent(23);
        }

        // Choose at most one eligible random event; use a randomized starting index to avoid first-ID bias.
        int offset = rng.nextInt(EventCatalog.ALL.length);

        for (int i = 0; i < EventCatalog.ALL.length; i++) {
            EventCatalog.Event e =
                    EventCatalog.ALL[(offset + i) % EventCatalog.ALL.length];

            if (day < e.from() || day > e.until() ||
                    (!e.repeatable() && completed[e.id()]) ||
                    e.probability() == 0) {
                continue;
            }

            if (rng.nextInt(100) < e.probability()) {
                addEvent(e.id());
                break;
            }
        }
    }

    public void endDay() {
        running();

        if (ticket != null || events.peek() != 0) {
            throw new IllegalStateException(
                    "Resolve events or active expedition first");
        }

        daysCompleted++;

        for (Survivor s : roster.active()) {
            if (s.id == dutyId && !s.away) {
                s.morale = Survivor.clamp(s.morale + 1);
            }

            s.daily();
        }

        cleanup();

        if (!ending.equals("NONE")) return;

        log("Day completed.");

        if (day == 30) {
            int alive = roster.active().length;

            ending = !(military || neighbour)
                    ? "FORGOTTEN"
                    : alive == 4
                    ? "PERFECT_SURVIVAL"
                    : alive == 1
                    ? "LAST_SURVIVOR"
                    : military
                    ? "MILITARY_RESCUE"
                    : "NEIGHBOUR_RESCUE";

            return;
        }

        day++;

        beginDay();

        if (ending.equals("NONE")) {
            dutyId = duties.take(roster);
        }
    }

    public View view() {
        if (!started) {
            throw new IllegalStateException("Not started");
        }

        return new View(
                day,
                ending,
                roster.views(),
                stock.views(),
                eventView(),
                journal.view(),
                dutyId,
                ticket != null || returnData != null,
                returnDay,
                animations.view(),
                stats()
        );
    }

    public int[] inventoryTraversal(String order) {
        if (!order.equals("IN") &&
                !order.equals("PRE") &&
                !order.equals("POST")) {
            throw new IllegalArgumentException("Bad traversal");
        }

        return stock.traverse(order);
    }

    public Save save() {
        if (!started) {
            throw new IllegalStateException("Not started");
        }

        Schedule.Entry[] q = schedule.view();
        Scheduled[] a = new Scheduled[q.length];

        for (int i = 0; i < q.length; i++) {
            a[i] = new Scheduled(q[i].day(), q[i].eventId());
        }

        return new Save(
                day, ending, rng.state,
                roster.views(), stock.views(),
                journal.view(), duties.nextId(), dutyId,
                events.view(), a, completed.clone(),
                military, neighbour, started,
                ticket, returnData, returnDay,
                animationId, animations.view(), stats()
        );
    }

    public static SurvivalGame restore(Save save) {
        SurvivalGame g = new SurvivalGame(save.rngState());

        g.day = save.day();
        g.ending = save.ending();
        g.started = save.started();

        for (SurvivorView v : save.survivors()) {
            g.roster.add(Survivor.from(v));
        }

        g.duties.rebuild(g.roster.active(), save.nextDuty());
        g.dutyId = save.dutyId();

        g.stock.restore(save.inventory());
        g.journal.restore(save.journal());
        g.events.restore(save.pending());

        for (Scheduled e : save.scheduled()) {
            g.schedule.add(e.day(), e.eventId());
        }

        System.arraycopy(save.completed(), 0, g.completed, 0, 32);

        g.military = save.military();
        g.neighbour = save.neighbour();

        g.ticket = save.ticket();
        g.returnData = save.returnData();
        g.returnDay = save.returnDay();

        g.animationId = save.animationId();
        g.animations.restore(save.animations());

        Stats t = save.statistics();

        g.daysCompleted = t.daysCompleted();
        g.eventsResolved = t.eventsResolved();
        g.tripsStarted = t.tripsStarted();
        g.tripsReturned = t.tripsReturned();
        g.tripsLost = t.tripsLost();
        g.suppliesRecovered = t.suppliesRecovered();
        g.initialRescued = t.initialRescued();

        return g;
    }
}