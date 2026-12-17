package com.example.social.interaction;

import com.example.social.common.util.PageUtil;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

/** type = post | video | comment */
@RestController
@RequestMapping("/api/interactions")
@RequiredArgsConstructor
public class InteractionController {

    private final InteractionService interactionService;

    private TargetType parse(String type) {
        try {
            return TargetType.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Loai noi dung khong hop le: " + type);
        }
    }

    @PostMapping("/{type}/{id}/like")
    public InteractionService.LikeResult like(@PathVariable String type, @PathVariable Long id, Principal p) {
        return interactionService.toggleLike(p.getName(), parse(type), id);
    }

    @PostMapping("/{type}/{id}/save")
    public InteractionService.SaveResult save(@PathVariable String type, @PathVariable Long id, Principal p) {
        return interactionService.toggleSave(p.getName(), parse(type), id);
    }

    @PostMapping("/{type}/{id}/comments")
    public InteractionService.CommentDto comment(@PathVariable String type, @PathVariable Long id,
                                                 @Valid @RequestBody InteractionService.CommentRequest req, Principal p) {
        return interactionService.addComment(p.getName(), parse(type), id, req);
    }

    @GetMapping("/{type}/{id}/comments")
    public Page<InteractionService.CommentDto> comments(@PathVariable String type, @PathVariable Long id,
                                                        @RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "20") int size, Principal p) {
        return interactionService.listComments(p.getName(), parse(type), id, PageUtil.page(page), PageUtil.size(size));
    }

    /** Xoa binh luan cua chinh minh. */
    @DeleteMapping("/comments/{id}")
    public Map<String, Long> deleteComment(@PathVariable Long id, Principal p) {
        return Map.of("removed", interactionService.deleteComment(p.getName(), id));
    }

    @PostMapping("/{type}/{id}/share")
    public Map<String, Long> share(@PathVariable String type, @PathVariable Long id, Principal p) {
        return Map.of("shareCount", interactionService.share(p.getName(), parse(type), id));
    }
}
