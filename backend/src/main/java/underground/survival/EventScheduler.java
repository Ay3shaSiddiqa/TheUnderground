package underground.survival;

import java.io.Serializable;
import java.util.*;
import static underground.survival.SurvivalGame.*;

/** Owned by one game. Only advancing the day draws events. */
public final class EventScheduler {
    private final DeterministicRandom rng;
    private final Chances chances;
    private final Schedule delayed = new Schedule();
    private final IntQueue pending = new IntQueue();
    private final List<Incident> history = new ArrayList<>();
    private final Map<Integer,Integer> ready = new HashMap<>();
    private int generatedDay;
    private int patient;

    public record State(int day, long random, Chances chances, List<Incident> history,
                 Map<Integer,Integer> ready, List<Due> delayed, int patient) implements Serializable {}
    public record Due(int day, int id) implements Serializable {}

    EventScheduler(long seed, Chances chances) {
        rng = new DeterministicRandom(seed);
        this.chances = chances;
    }

    EventScheduler(State state) {
        this(state.random(), state.chances());
        generatedDay = state.day();
        patient = state.patient();
        history.addAll(state.history());
        for (var e : history) if (e.choice() == -1) pending.offer(e.id());
        ready.putAll(state.ready());
        for (var due : state.delayed()) delayed.add(due.day(), due.id());
    }

    State save() {
        return new State(generatedDay, rng.state, chances, List.copyOf(history), Map.copyOf(ready),
                Arrays.stream(delayed.view()).map(d -> new Due(d.day(), d.eventId())).toList(), patient);
    }

    List<Incident> today() {
        return history.stream().filter(e -> e.day() == generatedDay).toList();
    }

    boolean accepted(int id) {
        return history.stream().anyMatch(e -> e.id() == id && e.choice() == 0);
    }

    int next() { return pending.peek(); }
    int patient() { return patient; }

    private boolean seen(int id) {
        return history.stream().anyMatch(e -> e.id() == id);
    }

    private boolean scheduled(int id) {
        for (var d : delayed.view()) if (d.eventId() == id) return true;
        return false;
    }

    private int range(int low, int high) { return low + rng.nextInt(high - low + 1); }

    private static int group(int id) {
        return switch (id) {
            case 7, 8, 18, 25, 36 -> 7;
            case 10, 26 -> 10;
            case 13, 14, 23, 27, 35 -> 13;
            default -> id;
        };
    }

    private int cooldown(String family, int low, int high) {
        String prefix = "underground.cooldown." + family;
        int min = Integer.getInteger(prefix + ".min", low);
        int max = Integer.getInteger(prefix + ".max", high);
        if (min < 1 || max < min || max > 30) throw new IllegalArgumentException(prefix);
        return range(min, max);
    }

    private void enqueue(int day, int id, boolean forced) {
        int group = group(id);
        int wait = switch (group) {
            case 1 -> cooldown("roaches",5,8);
            case 2 -> cooldown("rats",5,8);
            case 7 -> cooldown("recreation",3,5);
            case 13 -> cooldown("radio",3,5);
            case 10 -> cooldown("traders",6,10);
            default -> range(3, 5);
        };
        ready.merge(group, day + wait, Math::max);
        if (id == 8) ready.put(8, day + cooldown("arguments",4,6));
        history.add(new Incident(day, id, -1, forced, ready.get(group), ready.getOrDefault(id, 0)));
        pending.offer(id);
    }

    static int phase(int day) { return day <= 7 ? 0 : day <= 15 ? 1 : day <= 23 ? 2 : 3; }

    private int weight(EventCatalog.Event e, int day, Inventory stock, List<Survivor> here, boolean overdue) {
        int id = e.id();
        if (day < e.from() || day > e.until() || (!e.repeatable() && seen(id))
                || day < ready.getOrDefault(group(id), 0) || day < ready.getOrDefault(id, 0)) return 0;
        int phase = phase(day);
        int danger = new int[]{1, 3, 6, 10}[phase];
        int morale = here.stream().mapToInt(s -> s.morale).min().orElseThrow();
        boolean strained = here.stream().anyMatch(EventScheduler::vulnerable);
        long players = here.stream().filter(s -> !s.sick && !s.injured && !exhausted(s)).count();
        int w = e.probability();
        return switch (id) {
            case 1, 2 -> scheduled(e.no().delayedId()) ? 0 : w * danger;
            case 4 -> stock.usable(2) ? w * danger : 0;
            case 5 -> strained && !scheduled(34) ? 12 * danger : 0;
            case 36 -> here.stream().filter(s -> (s.id==2 || s.id==3) && !vulnerable(s)).count()==2 ? w*3 : 0;
            case 7, 18 -> players >= 2 && stock.usable(e.yes().required()) ? w * 3 : 0;
            case 8 -> here.size() >= 2 ? (6 + (100 - morale) / 3) * danger : 0;
            case 10 -> scheduled(26) ? 0 : w * 3;
            case 12, 21 -> w * danger;
            case 13 -> stock.qty(7) > 0 ? w * danger : 0;
            case 14 -> stock.usable(7) ? w * (phase == 3 ? 12 : 3) : 0;
            case 20 -> Arrays.stream(stock.views()).anyMatch(v -> !v.consumable() && v.quantity() > 0)
                    ? w * danger : 0;
            case 23 -> overdue ? 70 : 0;
            case 25 -> morale < 35 && players >= 2 && stock.usable(9) ? 16 * danger : 0;
            case 9, 17 -> seen(22) || scheduled(22) ? 0 : w * 3;
            default -> w * 3;
        };
    }

    static boolean exhausted(Survivor s) { return s.fatigued || s.health <= 40 || s.thirst >= 75 || s.hunger >= 80; }
    private static boolean vulnerable(Survivor s) {
        return s.sick || s.injured || s.health < 75 || s.thirst >= 50 || s.hunger >= 60 || exhausted(s);
    }

    void generate(int day, Inventory stock, Roster roster, boolean overdue) {
        if (generatedDay == day) return;
        if (day != generatedDay + 1 || next() != 0) throw new IllegalStateException("Invalid day");
        generatedDay = day;
        var here = Arrays.stream(roster.active()).filter(s -> s.alive && !s.away).toList();
        if (day == 1) return;
        if (day == 15) enqueue(day, 27, true);
        if (here.isEmpty()) {
            if (day == 30) enqueue(day, 30, true);
            return;
        }

        // Preserve FIFO ties. Leave overflow in the queue, including on broadcast day.
        while (today().size() < (day == 30 ? 1 : 2)) {
            var due = delayed.pollDue(day);
            if (due == null) break;
            int id = due.eventId();
            if (id == 34 && here.stream().noneMatch(s -> s.id == patient && s.sick)) continue;
            if (id == 33 && stock.qty(1) == 0) continue;
            if (group(id) == 13 && day == 15) { delayed.add(16, id); continue; }
            enqueue(day, id, true);
        }
        if (day == 30) enqueue(day, 30, true);
        if (next() != 0) return;

        int roll = rng.nextInt(100);
        int count = roll < chances.quiet() ? 0 : roll < chances.quiet() + chances.single() ? 1 : 2;
        for (int slot = 0; slot < count; slot++) {
            var pool = new LinkedHashMap<Integer,Integer>();
            int total = 0;
            for (var e : EventCatalog.ALL) {
                int w = weight(e, day, stock, here, overdue);
                if (w > 0) { pool.put(e.id(), w); total += w; }
            }
            if (total == 0) break;
            int ticket = rng.nextInt(total);
            for (var entry : pool.entrySet()) {
                if ((ticket -= entry.getValue()) >= 0) continue;
                int id = entry.getKey();
                if (id == 5) {
                    var targets = here.stream().filter(EventScheduler::vulnerable).toList();
                    var target = targets.get(rng.nextInt(targets.size()));
                    target.sick = true;
                    patient = target.id;
                }
                enqueue(day, id, false);
                break;
            }
        }
    }

    void resolve(int choice, EventCatalog.Choice outcome) {
        int index = history.size() - pending.view().length;
        var old = history.get(index);
        history.set(index, new Incident(generatedDay, pending.poll(), choice, old.forced(),
                old.groupReady(), old.ready()));
        int id = outcome.delayedId();
        if (id == 0 || scheduled(id)) return;
        var follow = EventCatalog.find(id);
        if (!follow.repeatable() && seen(id)) return;
        int due = Math.max(follow.from(), generatedDay + outcome.delay() + range(0, 2));
        if (due <= follow.until()) delayed.add(due, id);
    }
}
