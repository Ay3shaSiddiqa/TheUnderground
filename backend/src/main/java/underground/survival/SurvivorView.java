package underground.survival;

public record SurvivorView(
    int id,
    String name,
    String role,
    int health,
    int hunger,
    int thirst,
    int morale,
    boolean alive,
    boolean sick,
    boolean injured,
    boolean away,
    boolean fed,
    boolean watered,
    int daysWithoutFood,
    int daysWithoutWater,
    int deathDay,
    String cause,
    boolean exhausted
) implements java.io.Serializable {}
