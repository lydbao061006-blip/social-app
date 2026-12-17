package com.example.social.chat;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;

/** Cac diem nhan WebSocket (STOMP): client gui toi /app/chat.send, /app/chat.typing */
@Controller
@RequiredArgsConstructor
public class ChatController {

    private final SimpMessagingTemplate messagingTemplate;
    private final ChatService chatService;

    @MessageMapping("/chat.send")
    public void send(@Payload ChatService.MessageRequest req, Principal principal) {
        ChatService.MessageDto saved = chatService.send(principal.getName(), req);
        // gui realtime cho nguoi nhan va ban than (de dong bo nhieu tab)
        messagingTemplate.convertAndSendToUser(req.receiverUsername(), "/queue/messages", saved);
        messagingTemplate.convertAndSendToUser(principal.getName(), "/queue/messages", saved);
    }

    @MessageMapping("/chat.typing")
    public void typing(@Payload ChatService.MessageRequest req, Principal principal) {
        messagingTemplate.convertAndSendToUser(req.receiverUsername(), "/queue/typing",
                Map.of("from", principal.getName()));
    }
}
