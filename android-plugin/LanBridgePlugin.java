package com.chebustudio.lowstrike;

import android.content.Context;
import android.net.wifi.WifiManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.PrintWriter;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Enumeration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Zero-dependency Offline LAN Multiplayer plugin for LowStrike.
 * Uses pure TCP JSON-lines (tcpNoDelay=true) + UDP broadcast auto-discovery.
 * Works on Android Hotspot and local Wi-Fi with zero internet required.
 */
@CapacitorPlugin(name = "LanBridge")
public class LanBridgePlugin extends Plugin {
    private static final int DEFAULT_PORT = 45678;
    private static final int DISCOVERY_PORT = 45679;
    private static final String BEACON_PREFIX = "LOWSTRIKE_LAN|";

    private ServerSocket serverSocket;
    private Socket clientSocket;
    private PrintWriter clientWriter;
    private final Map<String, Socket> hostClients = new ConcurrentHashMap<>();
    private final Map<String, PrintWriter> hostWriters = new ConcurrentHashMap<>();
    private final AtomicInteger clientSeq = new AtomicInteger(1);

    private final AtomicBoolean hosting = new AtomicBoolean(false);
    private final AtomicBoolean discovering = new AtomicBoolean(false);
    private volatile String beaconJson = "{}";
    private volatile int hostPort = DEFAULT_PORT;

    private DatagramSocket discoverySocket;
    private WifiManager.MulticastLock multicastLock;
    private final ExecutorService ioPool = Executors.newCachedThreadPool();

    private String detectLocalIp() {
        String fallback = "127.0.0.1";
        try {
            Enumeration<NetworkInterface> ifaces = NetworkInterface.getNetworkInterfaces();
            for (NetworkInterface nif : Collections.list(ifaces)) {
                if (!nif.isUp() || nif.isLoopback()) continue;
                String name = nif.getName().toLowerCase();
                Enumeration<InetAddress> addrs = nif.getInetAddresses();
                for (InetAddress addr : Collections.list(addrs)) {
                    if (!(addr instanceof Inet4Address) || addr.isLoopbackAddress()) continue;
                    String ip = addr.getHostAddress();
                    if (ip == null) continue;
                    // Prefer hotspot/ap/wlan interfaces
                    if (name.contains("ap") || name.contains("wlan") || name.contains("softap") || name.contains("swlan")) {
                        return ip;
                    }
                    if (ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")) {
                        fallback = ip;
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return fallback;
    }

    private void acquireMulticastLock() {
        try {
            WifiManager wm = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wm != null && multicastLock == null) {
                multicastLock = wm.createMulticastLock("lowstrike_lan_lock");
                multicastLock.setReferenceCounted(false);
                multicastLock.acquire();
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseMulticastLock() {
        try {
            if (multicastLock != null && multicastLock.isHeld()) {
                multicastLock.release();
            }
            multicastLock = null;
        } catch (Exception ignored) {
        }
    }

    private void stopHostInternal() {
        hosting.set(false);
        try {
            if (serverSocket != null) {
                serverSocket.close();
                serverSocket = null;
            }
        } catch (Exception ignored) {
        }
        for (Socket s : hostClients.values()) {
            try { s.close(); } catch (Exception ignored) {}
        }
        hostClients.clear();
        hostWriters.clear();
    }

    private void stopClientInternal() {
        try {
            if (clientSocket != null) {
                clientSocket.close();
                clientSocket = null;
            }
        } catch (Exception ignored) {
        }
        clientWriter = null;
    }

    private void stopDiscoveryInternal() {
        discovering.set(false);
        try {
            if (discoverySocket != null) {
                discoverySocket.close();
                discoverySocket = null;
            }
        } catch (Exception ignored) {
        }
        releaseMulticastLock();
    }

    @Override
    protected void handleOnDestroy() {
        stopAllInternal();
        ioPool.shutdownNow();
        super.handleOnDestroy();
    }

    private void stopAllInternal() {
        stopHostInternal();
        stopClientInternal();
        stopDiscoveryInternal();
    }

    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("available", true);
        ret.put("ip", detectLocalIp());
        ret.put("port", DEFAULT_PORT);
        call.resolve(ret);
    }

    @PluginMethod
    public void startHost(PluginCall call) {
        stopAllInternal();
        final int port = call.getInt("port", DEFAULT_PORT);
        hostPort = port;
        beaconJson = call.getString("roomJson", "{}");
        clientSeq.set(1);

        try {
            serverSocket = new ServerSocket();
            serverSocket.setReuseAddress(true);
            serverSocket.bind(new InetSocketAddress(port));
            hosting.set(true);
        } catch (Exception e) {
            call.reject("Не удалось запустить хост: " + e.getMessage());
            return;
        }

        // Accept TCP clients loop
        ioPool.execute(() -> {
            while (hosting.get() && serverSocket != null && !serverSocket.isClosed()) {
                try {
                    Socket sock = serverSocket.accept();
                    sock.setTcpNoDelay(true);
                    final String cid = "c" + clientSeq.getAndIncrement();
                    PrintWriter pw = new PrintWriter(new OutputStreamWriter(sock.getOutputStream(), StandardCharsets.UTF_8), true);
                    hostClients.put(cid, sock);
                    hostWriters.put(cid, pw);

                    JSObject joined = new JSObject();
                    joined.put("clientId", cid);
                    notifyListeners("clientConnected", joined);

                    ioPool.execute(() -> {
                        try (BufferedReader br = new BufferedReader(new InputStreamReader(sock.getInputStream(), StandardCharsets.UTF_8))) {
                            String line;
                            while ((line = br.readLine()) != null) {
                                JSObject msg = new JSObject();
                                msg.put("from", cid);
                                msg.put("data", line);
                                notifyListeners("message", msg);
                            }
                        } catch (Exception ignored) {
                        } finally {
                            hostClients.remove(cid);
                            hostWriters.remove(cid);
                            try { sock.close(); } catch (Exception ignored) {}
                            JSObject left = new JSObject();
                            left.put("clientId", cid);
                            notifyListeners("clientDisconnected", left);
                        }
                    });
                } catch (Exception e) {
                    if (hosting.get()) {
                        JSObject err = new JSObject();
                        err.put("message", e.getMessage());
                        notifyListeners("error", err);
                    }
                    break;
                }
            }
        });

        // UDP broadcast beacon loop for auto-discovery
        ioPool.execute(() -> {
            try (DatagramSocket udp = new DatagramSocket()) {
                udp.setBroadcast(true);
                while (hosting.get()) {
                    try {
                        byte[] payload = (BEACON_PREFIX + beaconJson).getBytes(StandardCharsets.UTF_8);
                        // Send to global broadcast
                        udp.send(new DatagramPacket(payload, payload.length, InetAddress.getByName("255.255.255.255"), DISCOVERY_PORT));
                        // Also send to subnet broadcast (helps Android hotspots)
                        String ip = detectLocalIp();
                        int lastDot = ip.lastIndexOf('.');
                        if (lastDot > 0) {
                            String bcast = ip.substring(0, lastDot) + ".255";
                            udp.send(new DatagramPacket(payload, payload.length, InetAddress.getByName(bcast), DISCOVERY_PORT));
                        }
                    } catch (Exception ignored) {
                    }
                    Thread.sleep(1100);
                }
            } catch (Exception ignored) {
            }
        });

        JSObject ret = new JSObject();
        ret.put("ip", detectLocalIp());
        ret.put("port", hostPort);
        call.resolve(ret);
    }

    @PluginMethod
    public void updateBeacon(PluginCall call) {
        beaconJson = call.getString("roomJson", "{}");
        call.resolve();
    }

    @PluginMethod
    public void sendToClient(PluginCall call) {
        String cid = call.getString("clientId", "");
        String data = call.getString("data", "");
        PrintWriter pw = hostWriters.get(cid);
        if (pw != null) {
            ioPool.execute(() -> {
                try {
                    synchronized (pw) {
                        pw.println(data);
                    }
                } catch (Exception ignored) {}
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void broadcast(PluginCall call) {
        String data = call.getString("data", "");
        String exclude = call.getString("excludeClientId", "");
        ioPool.execute(() -> {
            for (Map.Entry<String, PrintWriter> entry : hostWriters.entrySet()) {
                if (entry.getKey().equals(exclude)) continue;
                PrintWriter pw = entry.getValue();
                try {
                    synchronized (pw) {
                        pw.println(data);
                    }
                } catch (Exception ignored) {}
            }
        });
        call.resolve();
    }

    @PluginMethod
    public void startDiscovery(PluginCall call) {
        stopDiscoveryInternal();
        acquireMulticastLock();
        discovering.set(true);

        ioPool.execute(() -> {
            try {
                discoverySocket = new DatagramSocket(null);
                discoverySocket.setReuseAddress(true);
                discoverySocket.bind(new InetSocketAddress(DISCOVERY_PORT));
                byte[] buf = new byte[2048];
                while (discovering.get() && discoverySocket != null && !discoverySocket.isClosed()) {
                    DatagramPacket pkt = new DatagramPacket(buf, buf.length);
                    discoverySocket.receive(pkt);
                    String raw = new String(pkt.getData(), 0, pkt.getLength(), StandardCharsets.UTF_8);
                    if (raw.startsWith(BEACON_PREFIX)) {
                        JSObject found = new JSObject();
                        found.put("ip", pkt.getAddress().getHostAddress());
                        found.put("roomJson", raw.substring(BEACON_PREFIX.length()));
                        notifyListeners("roomFound", found);
                    }
                }
            } catch (Exception ignored) {
            } finally {
                releaseMulticastLock();
            }
        });

        call.resolve();
    }

    @PluginMethod
    public void stopDiscovery(PluginCall call) {
        stopDiscoveryInternal();
        call.resolve();
    }

    @PluginMethod
    public void connect(PluginCall call) {
        stopClientInternal();
        final String host = call.getString("host", "").trim();
        final int port = call.getInt("port", DEFAULT_PORT);
        if (host.isEmpty()) {
            call.reject("Укажите IP хоста");
            return;
        }

        ioPool.execute(() -> {
            try {
                Socket sock = new Socket();
                sock.connect(new InetSocketAddress(host, port), 4500);
                sock.setTcpNoDelay(true);
                clientSocket = sock;
                clientWriter = new PrintWriter(new OutputStreamWriter(sock.getOutputStream(), StandardCharsets.UTF_8), true);

                JSObject ok = new JSObject();
                ok.put("host", host);
                ok.put("port", port);
                notifyListeners("connected", ok);
                call.resolve(ok);

                try (BufferedReader br = new BufferedReader(new InputStreamReader(sock.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) {
                        JSObject msg = new JSObject();
                        msg.put("from", "host");
                        msg.put("data", line);
                        notifyListeners("message", msg);
                    }
                }
            } catch (Exception e) {
                call.reject("Не удалось подключиться: " + e.getMessage());
            } finally {
                stopClientInternal();
                JSObject disc = new JSObject();
                disc.put("reason", "closed");
                notifyListeners("disconnected", disc);
            }
        });
    }

    @PluginMethod
    public void send(PluginCall call) {
        String data = call.getString("data", "");
        PrintWriter pw = clientWriter;
        if (pw != null) {
            ioPool.execute(() -> {
                try {
                    synchronized (pw) {
                        pw.println(data);
                    }
                } catch (Exception ignored) {}
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        stopClientInternal();
        call.resolve();
    }

    @PluginMethod
    public void stopAll(PluginCall call) {
        stopAllInternal();
        call.resolve();
    }
}
