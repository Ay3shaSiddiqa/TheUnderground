
package underground.survival;

final class Survivor {
    final int id; 
    final String name, role;

    int health = 100, hunger = 0, thirst = 0, morale = 100;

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

    void daily() {
        if (!alive || away) return;

        hunger = fed ? 0 : clamp(hunger + 20);
        thirst = watered ? 0 : clamp(thirst + 25);

        if (hunger >= 60) hurt(10);
        if (thirst >= 50) hurt(15);

        if (sick) hurt(10);
        if (injured) hurt(5);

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
            alive, sick, injured, away, fed, watered
        );
    }

    static Survivor from(SurvivorView v) {
        Survivor s = new Survivor(v.id(), v.name(), v.role());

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

        return s;
    }
}
