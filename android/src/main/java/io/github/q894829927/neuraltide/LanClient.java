package io.github.q894829927.neuraltide;

import android.os.Handler;
import android.os.Looper;
import android.util.Patterns;

import androidx.webkit.JavaScriptReplyProxy;

import org.json.JSONException;
import org.json.JSONObject;

import java.net.Proxy;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;

// 网页只从 APK 加载。局域网客户端沿用电脑端的 /match 消息和重连协议。
final class LanClient {
    private static final Pattern LAN = Pattern.compile(
            "^(?:10\\.\\d+|192\\.168|172\\.(?:1[6-9]|2\\d|3[01]))\\.\\d+\\.\\d+$");
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final OkHttpClient client = new OkHttpClient.Builder()
            .proxy(Proxy.NO_PROXY).followRedirects(false).followSslRedirects(false).build();
    private WebSocket active;
    private int currentId;

    void receive(String data, JavaScriptReplyProxy reply) {
        if (data == null) return;
        try {
            JSONObject msg = new JSONObject(data);
            int id = msg.getInt("id");
            switch (msg.getString("type")) {
                case "open":
                    disconnect();
                    String address = msg.getString("address");
                    if (!address.matches("https?://[0-9.]+(:[0-9]{1,5})?")) {
                        post(reply, id, "close", 1008);
                        return;
                    }
                    Request request = new Request.Builder().url(address + "/match").build();
                    String host = request.url().host();
                    if (!Patterns.IP_ADDRESS.matcher(host).matches() || !LAN.matcher(host).matches()) {
                        post(reply, id, "close", 1008);
                        return;
                    }
                    currentId = id;
                    active = client.newWebSocket(request, listener(id, reply));
                    break;
                case "send":
                    if (id == currentId && active != null) active.send(msg.getString("text"));
                    break;
                case "close":
                    if (id == currentId) disconnect();
                    post(reply, id, "close", 1000);
                    break;
            }
        } catch (JSONException | IllegalArgumentException invalid) {
            // 只接受本机游戏发出的连接、发包和关闭命令。
            post(reply, currentId, "close", 1008);
        }
    }

    private WebSocketListener listener(int id, JavaScriptReplyProxy reply) {
        return new WebSocketListener() {
            private void dispatch(WebSocket socket, String type, Object value) {
                ui.post(() -> {
                    if (socket != active) return;
                    if ("close".equals(type)) active = null;
                    post(reply, id, type, value);
                });
            }
            @Override public void onOpen(WebSocket socket, Response response) {
                dispatch(socket, "open", null);
            }
            @Override public void onMessage(WebSocket socket, String text) {
                dispatch(socket, "message", text);
            }
            @Override public void onClosing(WebSocket socket, int code, String reason) {
                socket.close(1000, null);
                dispatch(socket, "close", code);
            }
            @Override public void onFailure(WebSocket socket, Throwable error, Response response) {
                dispatch(socket, "close", 1006);
            }
        };
    }

    private static void post(JavaScriptReplyProxy reply, int id, String type, Object value) {
        Map<String, Object> msg = new HashMap<>();
        msg.put("id", id);
        msg.put("type", type);
        msg.put("value", value);
        reply.postMessage(new JSONObject(msg).toString());
    }

    void disconnect() {
        if (active != null) active.cancel();
        active = null;
    }
}
