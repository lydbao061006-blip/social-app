package com.example.social.library;

import com.example.social.common.util.PageUtil;
import com.example.social.interaction.*;
import com.example.social.post.PostRepository;
import com.example.social.post.PostService;
import com.example.social.user.FollowRepository;
import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.video.VideoRepository;
import com.example.social.video.VideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.function.Function;

/** Thu vien ca nhan: noi dung da thich (tim) va da luu. Chi xem duoc cua chinh minh. */
@RestController
@RequestMapping("/api/library")
@RequiredArgsConstructor
public class LibraryController {

    /** type = POST | VIDEO; chi mot trong hai post/video co gia tri. */
    public record Item(String type, PostService.PostDto post, VideoService.VideoDto video) {}
    public record ItemPage(List<Item> items, boolean hasNext) {}

    private static final Set<TargetType> TYPES = Set.of(TargetType.POST, TargetType.VIDEO);

    private final LikeRepository likeRepository;
    private final SaveRepository saveRepository;
    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final PostRepository postRepository;
    private final VideoRepository videoRepository;
    private final PostService postService;
    private final VideoService videoService;

    @GetMapping("/liked")
    public ItemPage liked(@RequestParam(defaultValue = "0") int page,
                          @RequestParam(defaultValue = "12") int size, Principal p) {
        Long me = meId(p);
        Page<Like> pg = likeRepository.findByUserIdAndTargetTypeInOrderByCreatedAtDesc(
                me, TYPES, PageRequest.of(PageUtil.page(page), PageUtil.size(size)));
        return toPage(pg, Like::getTargetType, Like::getTargetId, me);
    }

    /** Video/bai viet da thich cua nguoi khac - chi khi ho bat "cho phep xem" (va tai khoan khong rieng tu hoac minh dang theo doi). */
    @GetMapping("/liked/user/{username}")
    public ItemPage likedOf(@PathVariable String username,
                            @RequestParam(defaultValue = "0") int page,
                            @RequestParam(defaultValue = "12") int size, Principal p) {
        Long me = meId(p);
        User owner = userRepository.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
        if (!owner.getId().equals(me)) {
            boolean allowed = owner.isShowLiked()
                    && (!owner.isPrivateAccount() || followRepository.existsByFollowerIdAndFollowingId(me, owner.getId()));
            if (!allowed) throw new AccessDeniedException("Danh sach da thich dang bi an");
        }
        Page<Like> pg = likeRepository.findByUserIdAndTargetTypeInOrderByCreatedAtDesc(
                owner.getId(), TYPES, PageRequest.of(PageUtil.page(page), PageUtil.size(size)));
        return toPage(pg, Like::getTargetType, Like::getTargetId, me);
    }

    @GetMapping("/saved")
    public ItemPage saved(@RequestParam(defaultValue = "0") int page,
                          @RequestParam(defaultValue = "12") int size, Principal p) {
        Long me = meId(p);
        Page<Save> pg = saveRepository.findByUserIdAndTargetTypeInOrderByCreatedAtDesc(
                me, TYPES, PageRequest.of(PageUtil.page(page), PageUtil.size(size)));
        return toPage(pg, Save::getTargetType, Save::getTargetId, me);
    }

    private Long meId(Principal p) {
        return userRepository.findByUsername(p.getName())
                .orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai")).getId();
    }

    /** Bo qua muc da bi xoa. */
    private <T> ItemPage toPage(Page<T> pg, Function<T, TargetType> typeOf, Function<T, Long> idOf, Long me) {
        List<Item> items = pg.getContent().stream().map(row -> {
            Long id = idOf.apply(row);
            if (typeOf.apply(row) == TargetType.POST) {
                return postRepository.findById(id)
                        .map(po -> new Item("POST", postService.toDto(po, me), null)).orElse(null);
            }
            return videoRepository.findById(id)
                    .filter(v -> !v.isPrivateVideo() || v.getUserId().equals(me))
                    .map(v -> new Item("VIDEO", null, videoService.toDto(v, me))).orElse(null);
        }).filter(java.util.Objects::nonNull).toList();
        return new ItemPage(items, pg.hasNext());
    }
}
