package com.example.social.feed;

import com.example.social.post.PostRepository;
import com.example.social.post.PostService;
import com.example.social.user.FollowRepository;
import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.video.VideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class FeedService {

    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final PostRepository postRepository;
    private final PostService postService;
    private final VideoService videoService;
    private final RecommendationService recommendationService;

    private User user(String username) {
        return userRepository.findByUsername(username).orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
    }

    /** Bang tin video "For You" (kieu TikTok). */
    public Page<VideoService.VideoDto> getForYou(String username, int page, int size) {
        Long meId = user(username).getId();
        return recommendationService.rankVideos(page, size).map(v -> videoService.toDto(v, meId));
    }

    /** Bang tin bai viet cua minh + nguoi minh theo doi (kieu Facebook). */
    public Page<PostService.PostDto> getFollowingFeed(String username, int page, int size) {
        Long meId = user(username).getId();
        List<Long> ids = new ArrayList<>(followRepository.findFollowingIds(meId));
        ids.add(meId);
        return postRepository.findByUserIdInOrderByCreatedAtDesc(ids, PageRequest.of(page, size))
                .map(p -> postService.toDto(p, meId));
    }
}
