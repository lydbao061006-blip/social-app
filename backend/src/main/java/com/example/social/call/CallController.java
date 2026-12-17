package com.example.social.call;

import com.example.social.chat.PresenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Signaling cho cuoc goi WebRTC (audio/video). Server chi chuyen tiep goi tin giua 2 nguoi;
 * luong audio/video di thang giua 2 trinh duyet (P2P).
 *
 * Client gui toi /app/call.signal, nguoi nhan nghe o /user/queue/call.
 * type: invite | accept | offer | answer | ice | reject | busy | end
 */
@Controller
@RequiredArgsConstructor
public class CallController {

    public record CallSignal(String to, String type, String callId, Boolean video, Object payload) {}

    private static final Set<String> TYPES =
            Set.of("invite", "accept", "offer", "answer", "ice", "reject", "busy", "end");

    private final SimpMessagingTemplate messaging;
    private final PresenceService presenceService;

    @MessageMapping("/call.signal")
    public void signal(@Payload CallSignal s, Principal principal) {
        if (s == null || s.to() == null || s.type() == null || !TYPES.contains(s.type())) return;
        String from = principal.getName();
        if (from.equals(s.to())) return;

        // Nguoi nhan offline -> bao lai cho nguoi goi ngay
        if ("invite".equals(s.type()) && !presenceService.isOnline(s.to())) {
            messaging.convertAndSendToUser(from, "/queue/call",
                    Map.of("from", s.to(), "type", "offline", "callId", String.valueOf(s.callId())));
            return;
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("from", from);
        out.put("type", s.type());
        out.put("callId", s.callId());
        out.put("video", Boolean.TRUE.equals(s.video()));
        out.put("payload", s.payload());
        messaging.convertAndSendToUser(s.to(), "/queue/call", out);
    }
}
