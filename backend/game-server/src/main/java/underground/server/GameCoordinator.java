package underground.server;

import org.springframework.stereotype.Component;
import underground.explore.Exploration;
import underground.explore.World;
import underground.survival.SurvivalGame;
import underground.survival.SearchSort;

/**
 * Single local playthrough. All writes (REST, WebSocket, ticks) take the same monitor.
 */
@Component
public class GameCoordinator {
    public record Snapshot(
        long runId,
        long version,
        String mode,
        boolean paused,
        SurvivalGame.View survival,
        Exploration.View exploration,
        Exploration.Result lastResult,
        String saveWarning
    ) {}

    private final SaveFile saves;
    private long runId;
    private long version;
    private long seed;
    private String mode = "MENU";
    private String saveWarning = "";
    private boolean connected;
    private boolean paused;
    private SurvivalGame survival;
    private World destroyed;
    private Exploration exploration;
    private Exploration.Result lastResult;

    public GameCoordinator(SaveFile saves) {
        this.saves = saves;
    }

    private void changed() {
        version++;
    }

    public synchronized Snapshot snapshot() {
        return new Snapshot(
            runId,
            version,
            mode,
            paused,
            survival == null ? null : survival.view(),
            exploration == null ? null : exploration.view(),
            lastResult,
            saveWarning
        );
    }

    public synchronized Snapshot newGame(long seed) {
        this.seed = seed;
        runId++;
        mode = "SCAVENGING";
        survival = null;
        destroyed = null;
        lastResult = null;
        saveWarning = "";
        exploration = new Exploration(World.intact(seed), true, 1, 100, new int[16]);
        paused = !connected;
        changed();
        return snapshot();
    }

    private void bunker() {
        if (!mode.equals("BUNKER")) {
            throw new IllegalStateException("Action only available in bunker");
        }
    }

    public synchronized Snapshot ration(int id, boolean f, boolean w) {
        bunker();
        survival.ration(id, f, w);
        changed();
        return snapshot();
    }

    public synchronized Snapshot medkit(int id) {
        bunker();
        survival.medkit(id);
        changed();
        return snapshot();
    }

    public synchronized Snapshot event(int id, int choice) {
        bunker();
        survival.resolve(id, choice);
        checkEnding();
        changed();
        return snapshot();
    }

    public synchronized Snapshot endDay() {
        bunker();
        survival.endDay();
        destroyed.advance(survival.view().day());
        checkEnding();
        autoSave();
        changed();
        return snapshot();
    }

    private void checkEnding() {
        if (!survival.view().ending().equals("NONE")) {
            mode = "GAME_OVER";
        }
    }

    public synchronized Snapshot expedition(int id, int[] equipment) {
        bunker();
        if (!connected) {
            throw new IllegalStateException("Connect game socket first");
        }
        var t = survival.beginExpedition(id, equipment);
        destroyed.advance(survival.view().day());
        exploration = new Exploration(destroyed, false, id, t.health(), t.equipment());
        mode = "EXPEDITION";
        paused = false;
        lastResult = null;
        changed();
        return snapshot();
    }

    public synchronized void connection(boolean yes) {
        connected = yes;
        if (exploration != null) {
            exploration.clearInput();
            paused = !yes;
            changed();
        }
    }

    public synchronized void tick() {
        if (exploration == null || paused || !connected) {
            return;
        }
        exploration.tick();
        finishIfDone();
        changed();
    }

    public synchronized void command(String type, int x, int z, int sequence, int itemId, int targetId) {
        if (exploration == null || (paused && !type.equals("RESUME"))) {
            return;
        }
        switch (type) {
            case "MOVE" -> exploration.input(x, z, sequence);
            case "INTERACT" -> exploration.interact(targetId);
            case "DROP" -> exploration.drop(itemId);
            case "SELECT" -> exploration.select(itemId);
            case "USE" -> exploration.use();
            case "ATTACK" -> exploration.attack();
            case "EXIT" -> exploration.exit();
            case "PAUSE" -> {
                paused = true;
                exploration.clearInput();
            }
            case "RESUME" -> {
                paused = !connected;
                exploration.clearInput();
            }
            default -> throw new IllegalArgumentException("Unknown message");
        }
        finishIfDone();
        changed();
    }

    private void finishIfDone() {
        if (!exploration.finished()) {
            return;
        }
        lastResult = exploration.result();
        if (mode.equals("SCAVENGING")) {
            destroyed = World.destroyed(exploration.world(), seed);
            survival = new SurvivalGame(seed);
            survival.start(lastResult.loot(), lastResult.rescued());
        } else {
            survival.finishExpedition(new SurvivalGame.ReturnData(
                lastResult.survivorId(),
                lastResult.health(),
                lastResult.loot(),
                lastResult.equipment(),
                lastResult.safe(),
                lastResult.timedOut()
            ));
        }
        exploration = null;
        paused = false;
        mode = "BUNKER";
        checkEnding();
        autoSave();
    }

    public synchronized Snapshot save() {
        if (!mode.equals("BUNKER") && !mode.equals("GAME_OVER")) {
            throw new IllegalStateException("Save only inside bunker or after ending");
        }
        saves.write(new SaveFile.Data(1, seed, survival.save(), destroyed.save()));
        saveWarning = "";
        changed();
        return snapshot();
    }

    private void autoSave() {
        try {
            saves.write(new SaveFile.Data(1, seed, survival.save(), destroyed.save()));
            saveWarning = "";
        } catch (IllegalStateException e) {
            saveWarning = e.getMessage();
        }
    }

    public synchronized Snapshot load() {
        var d = saves.read();
        SurvivalGame restored = SurvivalGame.restore(d.survival());
        World world = World.restore(d.destroyed());
        seed = d.seed();
        survival = restored;
        destroyed = world;
        exploration = null;
        lastResult = null;
        paused = false;
        saveWarning = "";
        mode = "BUNKER";
        checkEnding();
        runId++;
        changed();
        return snapshot();
    }

    public synchronized Object diagnostics(String order) {
        bunker();
        var v = survival.view();
        return new Diagnostics(
            survival.inventoryTraversal(order),
            SearchSort.byHealth(v.survivors()),
            SearchSort.scarcity(v.inventory())
        );
    }

    public record Diagnostics(
        int[] traversal,
        underground.survival.SurvivorView[] byHealth,
        underground.survival.ItemView[] byScarcity
    ) {}
}