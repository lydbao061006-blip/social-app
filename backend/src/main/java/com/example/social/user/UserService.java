package com.example.social.user;

import com.example.social.interaction.LikeRepository;
import com.example.social.notification.NotificationService;
import com.example.social.video.VideoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class UserService {

    public record UserProfileDto(Long id, String username, String displayName, String avatarUrl, String bio,
                                 String website, long followers, long following, long likesReceived, long viewsReceived,
                                 boolean followedByMe, boolean me,
                                 boolean privateAccount, boolean likesPublic, boolean canView) {}

    public record SettingsDto(String username, String email, String displayName, LocalDateTime createdAt,
                              boolean privateAccount, boolean showLiked, boolean allowRepost,
                              boolean notifyLike, boolean notifyComment, boolean notifyShare, boolean notifyFollow) {}

    /** Cac truong null = giu nguyen. */
    public record SettingsUpdate(Boolean privateAccount, Boolean showLiked, Boolean allowRepost,
                                 Boolean notifyLike, Boolean notifyComment, Boolean notifyShare, Boolean notifyFollow) {}

    private final UserRepository userRepository;
    private final FollowRepository followRepository;
    private final NotificationService notificationService;
    private final LikeRepository likeRepository;
    private final VideoRepository videoRepository;
    private final PasswordEncoder passwordEncoder;

    public User getByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("Khong tim thay nguoi dung: " + username));
    }

    public UserProfileDto profile(String username, String viewerUsername) {
        User u = getByUsername(username);
        User viewer = getByUsername(viewerUsername);
        boolean isMe = u.getId().equals(viewer.getId());
        boolean followed = followRepository.existsByFollowerIdAndFollowingId(viewer.getId(), u.getId());
        return new UserProfileDto(u.getId(), u.getUsername(), u.getDisplayName(), u.getAvatarUrl(), u.getBio(),
                u.getWebsite(),
                followRepository.countByFollowingId(u.getId()),
                followRepository.countByFollowerId(u.getId()),
                likeRepository.countLikesReceivedBy(u.getId()),
                videoRepository.sumPublicViewsByUser(u.getId()),
                followed, isMe,
                u.isPrivateAccount(), u.isShowLiked(), isMe || !u.isPrivateAccount() || followed);
    }

    @Transactional
    public UserProfileDto updateProfile(String username, String displayName, String bio, String avatarUrl, String website) {
        User u = getByUsername(username);
        if (displayName != null && !displayName.isBlank()) u.setDisplayName(displayName);
        if (bio != null) u.setBio(bio);
        if (website != null) {
            String w = website.trim();
            if (w.length() > 255) throw new IllegalArgumentException("Link website toi da 255 ky tu");
            u.setWebsite(w.isEmpty() ? null : w);
        }
        if (avatarUrl != null && !avatarUrl.isBlank()) u.setAvatarUrl(avatarUrl);
        userRepository.save(u);
        return profile(username, username);
    }

    @Transactional
    public void follow(String me, String target) {
        User a = getByUsername(me);
        User b = getByUsername(target);
        if (a.getId().equals(b.getId())) throw new IllegalArgumentException("Khong the tu theo doi chinh minh");
        if (!followRepository.existsByFollowerIdAndFollowingId(a.getId(), b.getId())) {
            Follow f = new Follow();
            f.setFollowerId(a.getId());
            f.setFollowingId(b.getId());
            followRepository.save(f);
            notificationService.push(b.getId(), "FOLLOW", Map.of("fromUser", me));
        }
    }

    @Transactional
    public void unfollow(String me, String target) {
        User a = getByUsername(me);
        User b = getByUsername(target);
        followRepository.deleteByFollowerIdAndFollowingId(a.getId(), b.getId());
    }

    public List<UserSummary> search(String q) {
        if (q == null || q.isBlank()) return List.of();
        return userRepository
                .findTop20ByUsernameContainingIgnoreCaseOrDisplayNameContainingIgnoreCase(q, q)
                .stream().map(UserSummary::from).toList();
    }

    // ===== Cai dat =====

    public SettingsDto settings(String username) {
        User u = getByUsername(username);
        return toSettings(u);
    }

    @Transactional
    public SettingsDto updateSettings(String username, SettingsUpdate r) {
        User u = getByUsername(username);
        if (r.privateAccount() != null) u.setPrivateAccount(r.privateAccount());
        if (r.showLiked() != null) u.setShowLiked(r.showLiked());
        if (r.allowRepost() != null) u.setAllowRepost(r.allowRepost());
        if (r.notifyLike() != null) u.setNotifyLike(r.notifyLike());
        if (r.notifyComment() != null) u.setNotifyComment(r.notifyComment());
        if (r.notifyShare() != null) u.setNotifyShare(r.notifyShare());
        if (r.notifyFollow() != null) u.setNotifyFollow(r.notifyFollow());
        userRepository.save(u);
        return toSettings(u);
    }

    @Transactional
    public void changePassword(String username, String current, String next) {
        User u = getByUsername(username);
        if (current == null || !passwordEncoder.matches(current, u.getPasswordHash())) {
            throw new IllegalArgumentException("Mat khau hien tai khong dung");
        }
        if (next == null || next.length() < 6 || next.length() > 100) {
            throw new IllegalArgumentException("Mat khau moi phai tu 6 den 100 ky tu");
        }
        if (passwordEncoder.matches(next, u.getPasswordHash())) {
            throw new IllegalArgumentException("Mat khau moi phai khac mat khau hien tai");
        }
        u.setPasswordHash(passwordEncoder.encode(next));
        userRepository.save(u);
    }

    private SettingsDto toSettings(User u) {
        return new SettingsDto(u.getUsername(), u.getEmail(), u.getDisplayName(), u.getCreatedAt(),
                u.isPrivateAccount(), u.isShowLiked(), u.isAllowRepost(),
                u.isNotifyLike(), u.isNotifyComment(), u.isNotifyShare(), u.isNotifyFollow());
    }

    /** Nguoi xem co duoc xem noi dung cua chu tai khoan khong (tai khoan rieng tu chi cho nguoi theo doi). */
    public boolean canView(User owner, User viewer) {
        return !owner.isPrivateAccount() || owner.getId().equals(viewer.getId())
                || followRepository.existsByFollowerIdAndFollowingId(viewer.getId(), owner.getId());
    }
}
