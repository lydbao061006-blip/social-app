package com.example.social.interaction;

import com.example.social.notification.NotificationService;
import com.example.social.post.Post;
import com.example.social.post.PostRepository;
import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.user.UserSummary;
import com.example.social.video.Video;
import com.example.social.video.VideoRepository;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class InteractionService {

    public record LikeResult(boolean liked, long likeCount) {}
    public record SaveResult(boolean saved) {}
    public record CommentRequest(@NotBlank String content, Long parentId) {}
    public record CommentDto(Long id, UserSummary author, String content, Long parentId,
                             LocalDateTime createdAt, long likeCount, boolean likedByMe) {}

    private final LikeRepository likeRepository;
    private final CommentRepository commentRepository;
    private final ShareRepository shareRepository;
    private final SaveRepository saveRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final VideoRepository videoRepository;
    private final NotificationService notificationService;

    private User user(String username) {
        return userRepository.findByUsername(username).orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
    }

    private Long ownerOf(TargetType type, Long id) {
        Optional<Long> owner = switch (type) {
            case POST -> postRepository.findById(id).map(Post::getUserId);
            case VIDEO -> videoRepository.findById(id).map(Video::getUserId);
            case COMMENT -> commentRepository.findById(id).map(Comment::getUserId);
        };
        return owner.orElseThrow(() -> new NoSuchElementException("Khong tim thay noi dung"));
    }

    @Transactional
    public LikeResult toggleLike(String username, TargetType type, Long targetId) {
        User me = user(username);
        Long ownerId = ownerOf(type, targetId);
        Optional<Like> existing = likeRepository.findByUserIdAndTargetTypeAndTargetId(me.getId(), type, targetId);
        boolean liked;
        if (existing.isPresent()) {
            likeRepository.delete(existing.get());
            liked = false;
        } else {
            Like l = new Like();
            l.setUserId(me.getId());
            l.setTargetType(type);
            l.setTargetId(targetId);
            likeRepository.save(l);
            liked = true;
            if (!ownerId.equals(me.getId())) {
                notificationService.push(ownerId, "LIKE",
                        Map.of("fromUser", username, "targetType", type.name(), "targetId", targetId));
            }
        }
        return new LikeResult(liked, likeRepository.countByTargetTypeAndTargetId(type, targetId));
    }

    /** Luu / bo luu bai viet hoac video (chi nguoi luu moi thay). */
    @Transactional
    public SaveResult toggleSave(String username, TargetType type, Long targetId) {
        if (type == TargetType.COMMENT) throw new IllegalArgumentException("Khong the luu binh luan");
        User me = user(username);
        ownerOf(type, targetId);   // kiem tra ton tai
        Optional<Save> existing = saveRepository.findByUserIdAndTargetTypeAndTargetId(me.getId(), type, targetId);
        if (existing.isPresent()) {
            saveRepository.delete(existing.get());
            return new SaveResult(false);
        }
        Save s = new Save();
        s.setUserId(me.getId());
        s.setTargetType(type);
        s.setTargetId(targetId);
        saveRepository.save(s);
        return new SaveResult(true);
    }

    @Transactional
    public CommentDto addComment(String username, TargetType type, Long targetId, CommentRequest req) {
        User me = user(username);
        Long ownerId = ownerOf(type, targetId);
        Comment c = new Comment();
        c.setUserId(me.getId());
        c.setTargetType(type);
        c.setTargetId(targetId);
        c.setParentId(req.parentId());
        c.setContent(req.content().trim());
        commentRepository.save(c);
        if (!ownerId.equals(me.getId())) {
            notificationService.push(ownerId, "COMMENT",
                    Map.of("fromUser", username, "targetType", type.name(), "targetId", targetId));
        }
        return toDto(c, me.getId());
    }

    public Page<CommentDto> listComments(String viewer, TargetType type, Long targetId, int page, int size) {
        Long viewerId = user(viewer).getId();
        return commentRepository
                .findByTargetTypeAndTargetIdOrderByCreatedAtDesc(type, targetId, PageRequest.of(page, size))
                .map(c -> toDto(c, viewerId));
    }

    /** Xoa binh luan cua chinh minh (kem luot thich va cac tra loi cua no). Tra ve so binh luan da xoa. */
    @Transactional
    public long deleteComment(String username, Long commentId) {
        Long meId = user(username).getId();
        Comment c = commentRepository.findById(commentId)
                .orElseThrow(() -> new NoSuchElementException("Khong tim thay binh luan"));
        if (!c.getUserId().equals(meId)) throw new AccessDeniedException("Khong phai binh luan cua ban");
        long removed = 1;
        for (Comment reply : commentRepository.findByParentId(commentId)) {
            likeRepository.deleteByTargetTypeAndTargetId(TargetType.COMMENT, reply.getId());
            commentRepository.delete(reply);
            removed++;
        }
        likeRepository.deleteByTargetTypeAndTargetId(TargetType.COMMENT, commentId);
        commentRepository.delete(c);
        return removed;
    }

    @Transactional
    public long share(String username, TargetType type, Long targetId) {
        User me = user(username);
        Long ownerId = ownerOf(type, targetId);
        Share s = new Share();
        s.setUserId(me.getId());
        s.setTargetType(type);
        s.setTargetId(targetId);
        shareRepository.save(s);
        if (!ownerId.equals(me.getId())) {
            notificationService.push(ownerId, "SHARE",
                    Map.of("fromUser", username, "targetType", type.name(), "targetId", targetId));
        }
        return shareRepository.countByTargetTypeAndTargetId(type, targetId);
    }

    private CommentDto toDto(Comment c, Long viewerId) {
        UserSummary author = userRepository.findById(c.getUserId()).map(UserSummary::from).orElse(null);
        return new CommentDto(c.getId(), author, c.getContent(), c.getParentId(), c.getCreatedAt(),
                likeRepository.countByTargetTypeAndTargetId(TargetType.COMMENT, c.getId()),
                likeRepository.existsByUserIdAndTargetTypeAndTargetId(viewerId, TargetType.COMMENT, c.getId()));
    }
}
