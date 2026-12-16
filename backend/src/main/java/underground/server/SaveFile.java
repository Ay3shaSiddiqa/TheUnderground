package underground.server;

import java.io.*;
import java.nio.file.*;
import underground.survival.Campaign;

/** Trusted local sessions only. Each command works on a private copy until it succeeds. */
final class SaveFile {
    private final Path directory;

    SaveFile(Path directory) { this.directory = directory; }
    void initialize() throws IOException { Files.createDirectories(directory); }
    boolean exists(String id) { return Files.isRegularFile(directory.resolve(id)); }

    Campaign read(String id) throws IOException, ClassNotFoundException {
        if (!exists(id)) return new Campaign();
        try (var in = new ObjectInputStream(Files.newInputStream(directory.resolve(id)))) {
            return (Campaign) in.readObject();
        }
    }

    void write(String id, Campaign game) throws IOException {
        Path tmp = Files.createTempFile(directory, "run", ".tmp");
        try {
            try (var out = new ObjectOutputStream(Files.newOutputStream(tmp))) {
                out.writeObject(game);
            }
            Files.move(tmp, directory.resolve(id), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(tmp);
        }
    }
}
