package com.example.social.post;

import com.example.social.interaction.*;
import com.example.social.user.FollowRepository;
import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.user.UserSummary;
import com.example.social.video.Video;
import com.example.social.video.VideoRepository;
import com.example.social.video.VideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class PostService {

    public record CreatePostRequest(String content, String imageUrl) {}

    public record RepostRequest(String content) {}

    /**
     * repostOf: bai goc neu day la bai dang lai (null neu bai goc da bi xoa hoac khong phai repost).
     * isVideoRepost / repostVideo: bai dang lai mot video (repostVideo = null neu video da bi xoa hoac chuyen rieng tu).
     */
    public record PostDto(Long id, UserSummary author, String content, String imageUrl, LocalDateTime createdAt,
                          long likeCount, long commentCount, long shareCount, boolean likedByMe,
                          boolean savedByMe, boolean isRepost, long repostCount, PostDto repostOf,
                          boolean isVideoRepost, VideoService.VideoDto repostVideo) {}

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final LikeRepository likeRepository;
    private final CommentRepository commentRepository;
    private final ShareRepository shareRepository;
    private final SaveRepository saveRepository;
    private final FollowRepository followRepository;
    private final VideoRepository videoRepository;
    private final VideoService videoService;

    private User user(String username) {
        return userRepository.findByUsername(username).orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
    }

    public PostDto create(String username, CreatePostRequest req) {
        boolean noText = req.content() == null || req.content().isBlank();
        boolean noImage = req.imageUrl() == null || req.imageUrl().isBlank();
        if (noText && noImage) throw new IllegalArgumentException("Bai viet phai co noi dung hoac anh");
        User me = user(username);
        Post p = new Post();
        p.setUserId(me.getId());
        p.setContent(noText ? null : req.content().trim());
        p.setImageUrl(noImage ? null : req.imageUrl());
        postRepository.save(p);
        return toDto(p, me.getId());
    }

    /** Dang lai bai viet (kem loi binh tuy chon). Dang lai bai repost thi tro ve bai goc. */
    @Transactional
    public PostDto repost(String username, Long id, RepostRequest req) {
        User me = user(username);
        Post target = postRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khong tim thay bai viet"));
        if (target.getRepostVideoId() != null) return repostVideo(username, target.getRepostVideoId(), req);
        Long rootId = target.getRepostOfId() != null ? target.getRepostOfId() : target.getId();
        Post root = postRepository.findById(rootId).orElseThrow(() -> new NoSuchElementException("Bai viet goc da bi xoa"));
        if (!root.getUserId().equals(me.getId())) {
            User author = userRepository.findById(root.getUserId()).orElseThrow(() -> new NoSuchElementException("Bai viet goc da bi xoa"));
            if (!author.isAllowRepost()) throw new IllegalArgumentException("Tac gia khong cho phep dang lai bai viet nay");
        }
        Post p = new Post();
        p.setUserId(me.getId());
        String comment = req == null || req.content() == null ? "" : req.content().trim();
        p.setContent(comment.isEmpty() ? null : comment);
        p.setRepostOfId(rootId);
        postRepository.save(p);
        return toDto(p, me.getId());
    }

    /** Dang lai video len trang ca nhan (kem loi binh tuy chon). Khong dang lai video rieng tu / cua chinh minh. */
    @Transactional
    public PostDto repostVideo(String username, Long videoId, RepostRequest req) {
        User me = user(username);
        Video v = videoRepository.findById(videoId).orElseThrow(() -> new NoSuchElementException("Khong tim thay video"));
        if (v.isPrivateVideo() || v.getStatus() != Video.Status.READY) {
            throw new IllegalArgumentException("Khong the dang lai video nay");
        }
        if (v.getUserId().equals(me.getId())) throw new IllegalArgumentException("Day la video cua ban");
        User author = userRepository.findById(v.getUserId()).orElseThrow(() -> new NoSuchElementException("Khong tim thay video"));
        if (author.isPrivateAccount() && !followRepository.existsByFollowerIdAndFollowingId(me.getId(), author.getId())) {
            throw new NoSuchElementException("Khong tim thay video");
        }
        if (!author.isAllowRepost()) throw new IllegalArgumentException("Tac gia khong cho phep dang lai video nay");
        if (postRepository.existsByUserIdAndRepostVideoId(me.getId(), videoId)) {
            throw new IllegalArgumentException("Ban da dang lai video nay roi");
        }
        Post p = new Post();
        p.setUserId(me.getId());
        String comment = req == null || req.content() == null ? "" : req.content().trim();
        p.setContent(comment.isEmpty() ? null : comment);
        p.setRepostVideoId(videoId);
        postRepository.save(p);
        return toDto(p, me.getId());
    }

    public PostDto get(Long id, String viewer) {
        Post p = postRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khong tim thay bai viet"));
        return toDto(p, user(viewer).getId());
    }

    public Page<PostDto> getUserPosts(String username, String viewer, int page, int size) {
        User owner = user(username);
        Long viewerId = user(viewer).getId();
        if (owner.isPrivateAccount() && !owner.getId().equals(viewerId)
                && !followRepository.existsByFollowerIdAndFollowingId(viewerId, owner.getId())) {
            return Page.empty(PageRequest.of(page, size));
        }
        return postRepository.findByUserIdOrderByCreatedAtDesc(owner.getId(), PageRequest.of(page, size))
                .map(p -> toDto(p, viewerId));
    }

    @Transactional
    public void delete(String username, Long id) {
        Post p = postRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khong tim thay bai viet"));
        if (!p.getUserId().equals(user(username).getId())) throw new AccessDeniedException("Khong phai bai viet cua ban");
        likeRepository.deleteByTargetTypeAndTargetId(TargetType.POST, id);
        commentRepository.deleteByTargetTypeAndTargetId(TargetType.POST, id);
        shareRepository.deleteByTargetTypeAndTargetId(TargetType.POST, id);
        saveRepository.deleteByTargetTypeAndTargetId(TargetType.POST, id);
        postRepository.delete(p);
    }

    public PostDto toDto(Post p, Long viewerId) {
        PostDto original = null;
        if (p.getRepostOfId() != null) {
            original = postRepository.findById(p.getRepostOfId()).map(o -> toDto(o, viewerId)).orElse(null);
        }
        VideoService.VideoDto video = null;
        if (p.getRepostVideoId() != null) {
            video = videoRepository.findById(p.getRepostVideoId())
                    .filter(v -> v.getStatus() == Video.Status.READY && (!v.isPrivateVideo() || v.getUserId().equals(viewerId)))
                    .map(v -> videoService.toDto(v, viewerId)).orElse(null);
        }
        UserSummary author = userRepository.findById(p.getUserId()).map(UserSummary::from).orElse(null);
        return new PostDto(p.getId(), author, p.getContent(), p.getImageUrl(), p.getCreatedAt(),
                likeRepository.countByTargetTypeAndTargetId(TargetType.POST, p.getId()),
                commentRepository.countByTargetTypeAndTargetId(TargetType.POST, p.getId()),
                shareRepository.countByTargetTypeAndTargetId(TargetType.POST, p.getId()),
                likeRepository.existsByUserIdAndTargetTypeAndTargetId(viewerId, TargetType.POST, p.getId()),
                saveRepository.existsByUserIdAndTargetTypeAndTargetId(viewerId, TargetType.POST, p.getId()),
                p.getRepostOfId() != null || p.getRepostVideoId() != null,
                postRepository.countByRepostOfId(p.getId()),
                original,
                p.getRepostVideoId() != null,
                video);
    }
}
