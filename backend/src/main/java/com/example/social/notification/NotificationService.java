package com.example.social.notification;

import com.example.social.user.UserRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class NotificationService {

    public record NotificationDto(Long id, String type, String data, boolean read, LocalDateTime createdAt) {}

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;

    /** Luu thong bao va day realtime toi nguoi nhan qua /user/queue/notifications. */
    public void push(Long userId, String type, Map<String, ?> data) {
        // Ton trong cai dat thong bao day cua nguoi nhan
        var owner = userRepository.findById(userId).orElse(null);
        if (owner == null) return;
        boolean allowed = switch (type) {
            case "LIKE" -> owner.isNotifyLike();
            case "COMMENT" -> owner.isNotifyComment();
            case "SHARE" -> owner.isNotifyShare();
            case "FOLLOW" -> owner.isNotifyFollow();
            default -> true;
        };
        if (!allowed) return;
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        try {
            n.setData(objectMapper.writeValueAsString(data));
        } catch (JsonProcessingException e) {
            n.setData("{}");
        }
        notificationRepository.save(n);
        userRepository.findById(userId).ifPresent(u ->
                messagingTemplate.convertAndSendToUser(u.getUsername(), "/queue/notifications", toDto(n)));
    }

    public Page<NotificationDto> list(String username, int page, int size) {
        Long uid = userRepository.findByUsername(username).orElseThrow().getId();
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(uid, PageRequest.of(page, size)).map(this::toDto);
    }

    public long unreadCount(String username) {
        Long uid = userRepository.findByUsername(username).orElseThrow().getId();
        return notificationRepository.countByUserIdAndReadFalse(uid);
    }

    @Transactional
    public void markAllRead(String username) {
        Long uid = userRepository.findByUsername(username).orElseThrow().getId();
        notificationRepository.markAllRead(uid);
    }

    private NotificationDto toDto(Notification n) {
        return new NotificationDto(n.getId(), n.getType(), n.getData(), n.isRead(), n.getCreatedAt());
    }
}
