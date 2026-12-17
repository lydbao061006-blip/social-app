package com.example.social.chat;

import com.example.social.common.dto.ApiResponse;
import com.example.social.common.util.PageUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatRestController {

    private final ChatService chatService;

    @GetMapping("/conversations")
    public List<ChatService.ConversationDto> conversations(Principal p) {
        return chatService.listConversations(p.getName());
    }

    /** Mo (hoac tao moi) cuoc tro chuyen rieng voi 1 nguoi. */
    @PostMapping("/conversations/with/{username}")
    public ChatService.ConversationDto openWith(@PathVariable String username, Principal p) {
        return chatService.openWith(p.getName(), username);
    }

    @GetMapping("/conversations/{id}/messages")
    public Page<ChatService.MessageDto> messages(@PathVariable Long id,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "30") int size, Principal p) {
        return chatService.getMessages(p.getName(), id, PageUtil.page(page), PageUtil.size(size));
    }

    @PostMapping("/conversations/{id}/read")
    public ApiResponse<Void> read(@PathVariable Long id, Principal p) {
        chatService.markRead(p.getName(), id);
        return ApiResponse.message("OK");
    }

    @GetMapping("/presence/{username}")
    public Map<String, Boolean> presence(@PathVariable String username) {
        return Map.of("online", chatService.isOnline(username));
    }
}
