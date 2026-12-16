package underground.server;

import underground.survival.Campaign;

import com.sun.net.httpserver.*;
import java.io.*;
import java.lang.reflect.Array;
import java.net.*;
import java.nio.file.*;
import java.util.*;
import static java.nio.charset.StandardCharsets.UTF_8;

/** Local only. No client-supplied save paths or serialized objects. */
public final class GameServer {
    private final SaveFile sessions;

    GameServer(Path directory) { sessions = new SaveFile(directory); }

    private static String json(Object value) throws ReflectiveOperationException {
        if (value==null || value instanceof Boolean || value instanceof Number) return String.valueOf(value);
        if (value instanceof String s) return "\"" + s.replace("\\","\\\\").replace("\"","\\\"")
                .replace("\n","\\n").replace("\r","\\r").replace("\t","\\t") + "\"";
        if(value instanceof Record r) {
            var out=new StringJoiner(",","{","}");
            for(var c:r.getClass().getRecordComponents())
                out.add(json(c.getName())+":"+json(c.getAccessor().invoke(r)));
            return out.toString();
        }
        var out=new StringJoiner(",","[","]");
        if(value instanceof Iterable<?> list) for(Object entry:list) out.add(json(entry));
        else for(int i=0;i<Array.getLength(value);i++) out.add(json(Array.get(value,i)));
        return out.toString();
    }

    private synchronized String run(HttpExchange exchange) throws Exception {
        boolean diagnostics = exchange.getRequestURI().getPath().equals("/api/dsa/diagnostics");
        if (!diagnostics && !exchange.getRequestURI().getPath().equals("/api/game"))
            throw new IllegalArgumentException("Unknown route");
        if (!exchange.getRequestMethod().equals(diagnostics ? "GET" : "POST") || !"1".equals(exchange.getRequestHeaders().getFirst("X-Underground")))
            throw new IllegalArgumentException("Expected game command");
        byte[] input=exchange.getRequestBody().readNBytes(2049);
        if(input.length>2048) throw new IllegalArgumentException("Command too long");
        Map<String,String> args=new HashMap<>();
        if (!diagnostics) for(String pair:new String(input,UTF_8).split("&")){
            String[] kv=pair.split("=",2);
            if(kv.length!=2 || args.put(kv[0],URLDecoder.decode(kv[1],UTF_8))!=null)
                throw new IllegalArgumentException("Malformed command");
        }
        // Browsers send a bare UUID. Java CookieManager may quote it.
        String id = exchange.getRequestHeaders().getOrDefault("Cookie", List.of()).stream()
                .flatMap(header -> Arrays.stream(header.split("; *")))
                .filter(part -> part.startsWith("underground="))
                .map(part -> part.substring("underground=".length()).replaceFirst("^\"(.+)\"$", "$1"))
                .filter(value -> value.matches("[a-f0-9-]{36}")).findFirst().orElse("");
        if(id.isEmpty() || !sessions.exists(id)) {
            if(diagnostics) throw new IllegalStateException("No session");
            id=UUID.randomUUID().toString();
            exchange.getResponseHeaders().add("Set-Cookie","underground="+id+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000");
        }
        Campaign game = sessions.read(id);
        if(diagnostics) {
            String query = Objects.toString(exchange.getRequestURI().getQuery(), "order=IN");
            return json(game.diagnostics(query.replaceFirst("^order=", "")));
        }
        game.command(args,System.currentTimeMillis());
        String response=json(game.view());
        sessions.write(id, game);
        return response;
    }

    HttpServer start(int port) throws IOException {
        sessions.initialize();
        var http=HttpServer.create(new InetSocketAddress("127.0.0.1",port),0);
        http.createContext("/api/", exchange->{
            int status=200;
            String result;
            try {result=run(exchange);}
            catch(IllegalArgumentException|IllegalStateException ex) {
                status=409;
                result=ex instanceof NumberFormatException?"Invalid number":ex.getMessage();
            } catch(Exception ex) {
                ex.printStackTrace();
                status=500;
                result="Could not read or store the campaign.";
            }
            byte[] data=result.getBytes(UTF_8);
            exchange.getResponseHeaders().set("Content-Type",status==200?"application/json":"text/plain; charset=utf-8");
            exchange.getResponseHeaders().set("Cache-Control","no-store");
            exchange.sendResponseHeaders(status,data.length);
            try(var body=exchange.getResponseBody()){body.write(data);}
        });
        http.start();
        return http;
    }

    public static void main(String[] args) throws IOException {
        var path = Path.of(System.getProperty("user.home"), ".the-underground", "v1");
        var http = new GameServer(path).start(Integer.getInteger("port",8787));
        System.out.println("Dead by Dinner API ready on "+http.getAddress());
    }
}
