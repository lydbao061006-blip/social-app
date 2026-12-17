package com.example.social.video;

import com.example.social.interaction.*;
import com.example.social.media.StorageService;
import com.example.social.user.FollowRepository;
import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.user.UserSummary;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class VideoService {

    public record VideoDto(Long id, UserSummary author, String videoUrl, String thumbnailUrl, String caption,
                           long viewCount, String status, LocalDateTime createdAt,
                           long likeCount, long commentCount, long shareCount, boolean likedByMe, boolean savedByMe,
                           boolean isPrivate) {}

    private final VideoRepository videoRepository;
    private final UserRepository userRepository;
    private final LikeRepository likeRepository;
    private final CommentRepository commentRepository;
    private final ShareRepository shareRepository;
    private final SaveRepository saveRepository;
    private final StorageService storageService;
    private final FollowRepository followRepository;
    private final ApplicationEventPublisher publisher;

    private User user(String username) {
        return userRepository.findByUsername(username).orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
    }

    /** Upload video, luu DB (PROCESSING) roi giao cho consumer tao thumbnail o nen. */
    public VideoDto upload(String username, MultipartFile file, String caption, boolean isPrivate) throws IOException {
        String type = file.getContentType();
        if (file.isEmpty() || type == null || !type.startsWith("video/")) {
            throw new IllegalArgumentException("Chi chap nhan file video");
        }
        User me = user(username);
        String ext = StorageService.extension(file.getOriginalFilename());
        if (ext.isEmpty()) ext = ".mp4";

        Path tmp = Files.createTempFile("upload-", ext);
        file.transferTo(tmp);
        String url = storageService.uploadFile(tmp, "videos", type, ext);

        Video v = new Video();
        v.setUserId(me.getId());
        v.setVideoUrl(url);
        v.setCaption(caption == null ? "" : caption.trim());
        v.setStatus(Video.Status.PROCESSING);
        v.setPrivateVideo(isPrivate);
        videoRepository.save(v);

        publisher.publishEvent(new VideoProcessingConsumer.VideoUploadedEvent(v.getId(), tmp));
        return toDto(v, me.getId());
    }

    public VideoDto get(Long id, String viewer) {
        Video v = videoRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khong tim thay video"));
        Long viewerId = user(viewer).getId();
        if (v.isPrivateVideo() && !v.getUserId().equals(viewerId)) throw new NoSuchElementException("Khong tim thay video");
        return toDto(v, viewerId);
    }

    public Page<VideoDto> getUserVideos(String username, String viewer, int page, int size) {
        User owner = user(username);
        Long ownerId = owner.getId();
        Long viewerId = user(viewer).getId();
        if (owner.isPrivateAccount() && !ownerId.equals(viewerId)
                && !followRepository.existsByFollowerIdAndFollowingId(viewerId, ownerId)) {
            return Page.empty(PageRequest.of(page, size));
        }
        return videoRepository.findByUserIdAndStatusAndPrivateVideoFalseOrderByCreatedAtDesc(
                ownerId, Video.Status.READY, PageRequest.of(page, size)).map(v -> toDto(v, viewerId));
    }

    /** Video rieng tu cua chinh minh. */
    public Page<VideoDto> getMyPrivateVideos(String username, int page, int size) {
        Long meId = user(username).getId();
        return videoRepository.findByUserIdAndStatusAndPrivateVideoTrueOrderByCreatedAtDesc(
                meId, Video.Status.READY, PageRequest.of(page, size)).map(v -> toDto(v, meId));
    }

    @Transactional
    public VideoDto setPrivacy(String username, Long id, boolean isPrivate) {
        Video v = videoRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khong tim thay video"));
        Long meId = user(username).getId();
        if (!v.getUserId().equals(meId)) throw new AccessDeniedException("Khong phai video cua ban");
        v.setPrivateVideo(isPrivate);
        videoRepository.save(v);
        return toDto(v, meId);
    }

    @Transactional
    public void increaseView(Long id) {
        videoRepository.incrementView(id);
    }

    @Transactional
    public void delete(String username, Long id) {
        Video v = videoRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Khong tim thay video"));
        if (!v.getUserId().equals(user(username).getId())) throw new AccessDeniedException("Khong phai video cua ban");
        likeRepository.deleteByTargetTypeAndTargetId(TargetType.VIDEO, id);
        commentRepository.deleteByTargetTypeAndTargetId(TargetType.VIDEO, id);
        shareRepository.deleteByTargetTypeAndTargetId(TargetType.VIDEO, id);
        saveRepository.deleteByTargetTypeAndTargetId(TargetType.VIDEO, id);
        videoRepository.delete(v);
    }

    public VideoDto toDto(Video v, Long viewerId) {
        UserSummary author = userRepository.findById(v.getUserId()).map(UserSummary::from).orElse(null);
        return new VideoDto(v.getId(), author, v.getVideoUrl(), v.getThumbnailUrl(), v.getCaption(),
                v.getViewCount(), v.getStatus().name(), v.getCreatedAt(),
                likeRepository.countByTargetTypeAndTargetId(TargetType.VIDEO, v.getId()),
                commentRepository.countByTargetTypeAndTargetId(TargetType.VIDEO, v.getId()),
                shareRepository.countByTargetTypeAndTargetId(TargetType.VIDEO, v.getId()),
                likeRepository.existsByUserIdAndTargetTypeAndTargetId(viewerId, TargetType.VIDEO, v.getId()),
                saveRepository.existsByUserIdAndTargetTypeAndTargetId(viewerId, TargetType.VIDEO, v.getId()),
                v.isPrivateVideo());
    }
}
