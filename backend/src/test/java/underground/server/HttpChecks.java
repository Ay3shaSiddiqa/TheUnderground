package underground.server;

import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.util.Comparator;

/** Exercises the real HTTP handler, including reload from disk across a server restart. */
public final class HttpChecks {
    private static final HttpClient client = HttpClient.newBuilder()
            .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    private static String base;

    private static String send(String body, int expected) throws Exception {
        boolean diagnostics = body.startsWith("order=");
        var url = base + (diagnostics ? "dsa/diagnostics?" + body : "game");
        var request = HttpRequest.newBuilder(URI.create(url)).header("X-Underground","1");
        if (!diagnostics) request.POST(HttpRequest.BodyPublishers.ofString(body));
        var response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assert response.statusCode()==expected : body+" returned "+response.statusCode()+" "+response.body();
        return response.body();
    }

    public static void main(String[] args) throws Exception {
        var temp = Files.createTempDirectory("dbd-http");
        var server = new GameServer(temp).start(0);
        try {
            base = "http://127.0.0.1:"+server.getAddress().getPort()+"/api/";
            assert send("op=state",200).contains("\"day\":0");
            send("op=new&seed=42&revision=0",200);
            send("op=ready&revision=1",200);
            String paused = send("op=pause&revision=2",200);
            server.stop(0);
            server = new GameServer(temp).start(0);
            base = "http://127.0.0.1:"+server.getAddress().getPort()+"/api/";
            assert paused.equals(send("op=state",200));
            send("op=new&layout=grid&seed=42&revision=3",200);
            String bunker = send("op=exit&revision=4",200);
            send("op=exit&revision=4",409);
            send("op=ration&id=1&item=1&revision=5",409);
            send("op=next&day=1&revision=5&revision=5",409);
            assert send("order=IN",200).contains("\"traversal\":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]");
            assert send("order=PRE",200).contains("\"traversal\":[8,");
            assert send("order=POST",200).contains(",8]");
            send("order=unknown",409);
            assert bunker.equals(send("op=state",200));
            send("op=leave&layout=grid&id=1&revision=5",200);
            send("op=select&id=0&revision=6",200);
            send("op=use&revision=7",200);
            send("op=drop&id=0&revision=8",200);
            send("op=exit&revision=9",200);
            send("op=exit&revision=9",409);
            assert send("order=IN",200).contains("\"tripsReturned\":1");
            System.out.println("HTTP restart, rollback, replay, expedition and diagnostics checks passed");
        } finally {
            server.stop(0);
            try (var files=Files.walk(temp)) {
                for (var path:files.sorted(Comparator.reverseOrder()).toList()) Files.delete(path);
            }
        }
    }
}
