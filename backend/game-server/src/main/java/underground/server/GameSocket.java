package underground.server;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;

/**
 * One browser connection. New connection replaces the old one.
 */
@Component
public class GameSocket extends TextWebSocketHandler {
    public record Command(String type, int dx, int dz, int sequence, int itemId, int targetId) {}
    public record Envelope(String type, Object payload) {}

    private final GameCoordinator game;
    private final ObjectMapper mapper;
    private WebSocketSession active;
    private long sent = -1;

    public GameSocket(GameCoordinator game, ObjectMapper mapper) {
        this.game = game;
        this.mapper = mapper;
    }

    @Override
    public synchronized void afterConnectionEstablished(WebSocketSession s) throws Exception {
        WebSocketSession old = active;
        active = new ConcurrentWebSocketSessionDecorator(s, 3000, 256 * 1024);
        sent = -1;
        if (old != null && old.isOpen()) {
            old.close();
        }
        game.connection(true);
        publish();
    }

    @Override
    protected synchronized void handleTextMessage(WebSocketSession s, TextMessage message) throws Exception {
        if (active == null || !active.getId().equals(s.getId())) {
            return;
        }
        try {
            Command c = mapper.readValue(message.getPayload(), Command.class);
            game.command(c.type(), c.dx(), c.dz(), c.sequence(), c.itemId(), c.targetId());
            publish();
        } catch (Exception e) {
            if (active != null && active.isOpen()) {
                active.sendMessage(new TextMessage(mapper.writeValueAsString(
                    new Envelope("ERROR", e.getMessage() == null ? "Invalid command" : e.getMessage())
                )));
            }
        }
    }

    @Override
    public synchronized void afterConnectionClosed(WebSocketSession s, CloseStatus status) {
        if (active != null && active.getId().equals(s.getId())) {
            active = null;
            game.connection(false);
        }
    }

    @Scheduled(fixedRate = 50)
    public synchronized void tick() {
        game.tick();
        try {
            publish();
        } catch (Exception e) {
            WebSocketSession old = active;
            active = null;
            game.connection(false);
            if (old != null) {
                try {
                    old.close();
                } catch (Exception ignored) {}
            }
        }
    }

    private void publish() throws Exception {
        if (active == null || !active.isOpen()) {
            return;
        }
        var state = game.snapshot();
        if (state.version() == sent) {
            return;
        }
        active.sendMessage(new TextMessage(mapper.writeValueAsString(new Envelope("STATE", state))));
        sent = state.version();
    }
}