package com.example.social.notification;

import com.example.social.common.dto.ApiResponse;
import com.example.social.common.util.PageUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public Page<NotificationService.NotificationDto> list(@RequestParam(defaultValue = "0") int page,
                                                          @RequestParam(defaultValue = "20") int size, Principal p) {
        return notificationService.list(p.getName(), PageUtil.page(page), PageUtil.size(size));
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unread(Principal p) {
        return Map.of("count", notificationService.unreadCount(p.getName()));
    }

    @PostMapping("/read-all")
    public ApiResponse<Void> readAll(Principal p) {
        notificationService.markAllRead(p.getName());
        return ApiResponse.message("OK");
    }
}
