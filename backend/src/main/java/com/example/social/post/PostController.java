package com.example.social.post;

import com.example.social.common.dto.ApiResponse;
import com.example.social.common.util.PageUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;

    @PostMapping
    public PostService.PostDto create(@RequestBody PostService.CreatePostRequest req, Principal p) {
        return postService.create(p.getName(), req);
    }

    @PostMapping("/{id}/repost")
    public PostService.PostDto repost(@PathVariable Long id,
                                      @RequestBody(required = false) PostService.RepostRequest req, Principal p) {
        return postService.repost(p.getName(), id, req);
    }

    @GetMapping("/{id}")
    public PostService.PostDto get(@PathVariable Long id, Principal p) {
        return postService.get(id, p.getName());
    }

    @GetMapping("/user/{username}")
    public Page<PostService.PostDto> byUser(@PathVariable String username,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "10") int size, Principal p) {
        return postService.getUserPosts(username, p.getName(), PageUtil.page(page), PageUtil.size(size));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id, Principal p) {
        postService.delete(p.getName(), id);
        return ApiResponse.message("Da xoa bai viet");
    }
}
