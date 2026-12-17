package com.example.social.feed;

import com.example.social.common.util.PageUtil;
import com.example.social.post.PostService;
import com.example.social.video.VideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/feed")
@RequiredArgsConstructor
public class FeedController {

    private final FeedService feedService;

    @GetMapping("/videos")   // kieu TikTok "For You"
    public Page<VideoService.VideoDto> forYou(@RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size, Principal p) {
        return feedService.getForYou(p.getName(), PageUtil.page(page), PageUtil.size(size));
    }

    @GetMapping("/posts")    // kieu Facebook
    public Page<PostService.PostDto> following(@RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "10") int size, Principal p) {
        return feedService.getFollowingFeed(p.getName(), PageUtil.page(page), PageUtil.size(size));
    }
}
