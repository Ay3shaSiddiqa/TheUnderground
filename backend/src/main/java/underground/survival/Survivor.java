
package underground.survival;

final class Survivor {
    final int id; 
    final String name, role;

    int health = 100, hunger = 0, thirst = 0, morale = 100;

    int daysWithoutFood, daysWithoutWater, deathDay;
    String cause;
    boolean fatigued;
    boolean alive = true, sick = false, injured = false;
    boolean away = false, fed = false, watered = false;

    Survivor(int id, String name, String role) {
        this.id = id;
        this.name = name;
        this.role = role;
    }

    static int clamp(int x) {
        return Math.max(0, Math.min(100, x));
    }

    void hurt(int n) {
        health = clamp(health - n);

        if (health == 0) {
            alive = false;
            away = false;
        }
    }

    void die(int day, String reason) {
        alive = away = false;
        health = 0;
        deathDay = day;
        cause = reason;
    }

    void startExpedition() {
        // Restore HP only after departure is validated. Ration history still counts in the bunker.
        health = 100;
        away = true;
    }

    void daily(int day) {
        if (!alive || away) return;

        fatigued = false;
        daysWithoutFood = fed ? 0 : daysWithoutFood + 1;
        daysWithoutWater = watered ? 0 : daysWithoutWater + 1;
        hunger = fed ? 0 : clamp(hunger + 20);
        thirst = watered ? 0 : clamp(thirst + 25);

        if (daysWithoutWater >= 5 || daysWithoutFood >= 6) {
            die(day, daysWithoutWater >= 5 ? "dehydration" : "starvation");
            return;
        }
        if (hunger >= 60) hurt(10);
        if (!alive) die(day, "starvation");
        if (alive && thirst >= 50) hurt(15);

        if (!alive && cause == null) die(day, "dehydration");
        if (alive && sick) hurt(10);
        if (!alive && cause == null) die(day, "illness");
        if (alive && injured) {
            hurt(5);
            if (!alive) die(day, "an untreated injury");
        }

        morale = clamp(
            morale - 2
            - (hunger >= 60 ? 3 : 0)
            - (thirst >= 50 ? 4 : 0)
        );

        fed = false;
        watered = false;
    }

    SurvivorView view() {
        return new SurvivorView(
            id, name, role, health, hunger, thirst, morale,
            alive, sick, injured, away, fed, watered, daysWithoutFood, daysWithoutWater, deathDay, cause, EventScheduler.exhausted(this)
        );
    }

    static Survivor from(SurvivorView v) {
        Survivor s = new Survivor(v.id(), SurvivalGame.NAMES.get(v.id()-1), v.role());

        s.health = v.health();
        s.hunger = v.hunger();
        s.thirst = v.thirst();
        s.morale = v.morale();
        s.alive = v.alive();
        s.sick = v.sick();
        s.injured = v.injured();
        s.away = v.away();
        s.fed = v.fed();
        s.watered = v.watered();

        s.daysWithoutFood = v.daysWithoutFood();
        s.daysWithoutWater = v.daysWithoutWater();
        s.deathDay = v.deathDay();
        s.cause = v.cause();
        s.fatigued = v.exhausted() && !EventScheduler.exhausted(s);
        return s;
    }
}
