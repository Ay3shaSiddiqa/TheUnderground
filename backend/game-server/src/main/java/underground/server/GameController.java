package underground.server;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class GameController {
    private final GameCoordinator game;

    public GameController(GameCoordinator game) {
        this.game = game;
    }

    public record NewGame(long seed) {}
    public record Rations(int survivorId, boolean food, boolean water) {}
    public record Target(int survivorId) {}
    public record Choice(int eventId, int choiceIndex) {}
    public record Expedition(int survivorId, int[] equipment) {}

    @PostMapping("/game/new")
    GameCoordinator.Snapshot start(@RequestBody NewGame r) {
        return game.newGame(r.seed());
    }

    @GetMapping("/game/state")
    GameCoordinator.Snapshot state() {
        return game.snapshot();
    }

    @PostMapping("/survival/rations")
    GameCoordinator.Snapshot ration(@RequestBody Rations r) {
        return game.ration(r.survivorId(), r.food(), r.water());
    }

    @PostMapping("/survival/medkit")
    GameCoordinator.Snapshot medkit(@RequestBody Target r) {
        return game.medkit(r.survivorId());
    }

    @PostMapping("/survival/end-day")
    GameCoordinator.Snapshot end() {
        return game.endDay();
    }

    @PostMapping("/events/resolve")
    GameCoordinator.Snapshot choice(@RequestBody Choice r) {
        return game.event(r.eventId(), r.choiceIndex());
    }

    @PostMapping("/expedition/start")
    GameCoordinator.Snapshot expedition(@RequestBody Expedition r) {
        return game.expedition(r.survivorId(), r.equipment());
    }

    @PostMapping("/game/save")
    GameCoordinator.Snapshot save() {
        return game.save();
    }

    @PostMapping("/game/load")
    GameCoordinator.Snapshot load() {
        return game.load();
    }

    @GetMapping("/dsa/diagnostics")
    Object diagnostics(@RequestParam(defaultValue = "IN") String order) {
        return game.diagnostics(order);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity> bad(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity> conflict(IllegalStateException ex) {
        return ResponseEntity.status(409).body(Map.of("error", ex.getMessage()));
    }
}