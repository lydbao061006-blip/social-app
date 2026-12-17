package com.example.social.chat;

import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Theo doi online/offline: dem so phien WebSocket cua moi user (1 user co the mo nhieu tab).
 * Luu trong bo nho (1 server). Khi chay nhieu server, doi sang Redis (INCR/DECR theo key presence:{username}).
 */
@Service
@RequiredArgsConstructor
public class PresenceService {

    private final SimpMessagingTemplate messaging;
    private final Map<String, Integer> sessions = new ConcurrentHashMap<>();

    @EventListener
    public void onConnected(SessionConnectedEvent event) {
        Principal user = event.getUser();
        if (user == null) return;
        sessions.merge(user.getName(), 1, Integer::sum);
        broadcast(user.getName(), true);
    }

    @EventListener
    public void onDisconnected(SessionDisconnectEvent event) {
        Principal user = event.getUser();
        if (user == null) return;
        sessions.compute(user.getName(), (k, v) -> (v == null || v <= 1) ? null : v - 1);
        if (!sessions.containsKey(user.getName())) broadcast(user.getName(), false);
    }

    public boolean isOnline(String username) {
        return sessions.containsKey(username);
    }

    private void broadcast(String username, boolean online) {
        messaging.convertAndSend("/topic/presence", Map.of("username", username, "online", online));
    }
}
