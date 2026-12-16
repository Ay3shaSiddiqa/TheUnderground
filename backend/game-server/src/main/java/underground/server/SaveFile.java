package underground.server;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.*;
import org.springframework.stereotype.Component;
import underground.survival.SurvivalGame;
import underground.explore.World;

/**
 * Local trusted save, schema-versioned. Never accept arbitrary paths or uploaded save files.
 */
@Component
public class SaveFile {
    public record Data(int schema, long seed, SurvivalGame.Save survival, World.Data destroyed) {}

    private final ObjectMapper mapper;
    private final Path path = Path.of("saves", "slot1.json");

    public SaveFile(ObjectMapper mapper) {
        this.mapper = mapper;
    }

    public void write(Data d) {
        try {
            Files.createDirectories(path.getParent());
            Path tmp = path.resolveSibling("slot1.tmp");
            mapper.writeValue(tmp.toFile(), d);
            try {
                Files.move(tmp, path, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(tmp, path, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Save failed", e);
        }
    }

    public Data read() {
        try {
            Data d = mapper.readValue(path.toFile(), Data.class);
            if (d.schema() != 1) {
                throw new IllegalStateException("Unsupported save version");
            }
            return d;
        } catch (IOException e) {
            throw new IllegalStateException("Cannot load save", e);
        }
    }
}