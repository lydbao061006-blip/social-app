package com.example.social.feed;

import com.example.social.interaction.CommentRepository;
import com.example.social.interaction.LikeRepository;
import com.example.social.interaction.TargetType;
import com.example.social.video.Video;
import com.example.social.video.VideoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

/**
 * Goi y video "For You" kieu don gian:
 * diem = (luot xem + 3*like + 5*comment + 1) / (so gio + 2)^1.5  -> video moi + hot len truoc.
 * Ban demo: lay 100 video moi nhat roi xep hang trong bo nho. Ban lon: tinh diem dinh ky vao Redis (sorted set).
 */
@Service
@RequiredArgsConstructor
public class RecommendationService {

    private record Scored(Video video, double score) {}

    private final VideoRepository videoRepository;
    private final LikeRepository likeRepository;
    private final CommentRepository commentRepository;

    public Page<Video> rankVideos(int page, int size) {
        List<Video> candidates = videoRepository.findTop100ByStatusAndPrivateVideoFalseOrderByCreatedAtDesc(Video.Status.READY);
        LocalDateTime now = LocalDateTime.now();

        List<Video> ranked = candidates.stream()
                .map(v -> new Scored(v, score(v, now)))
                .sorted(Comparator.comparingDouble(Scored::score).reversed())
                .map(Scored::video)
                .toList();

        int from = Math.min(page * size, ranked.size());
        int to = Math.min(from + size, ranked.size());
        return new PageImpl<>(ranked.subList(from, to), PageRequest.of(page, size), ranked.size());
    }

    private double score(Video v, LocalDateTime now) {
        long likes = likeRepository.countByTargetTypeAndTargetId(TargetType.VIDEO, v.getId());
        long comments = commentRepository.countByTargetTypeAndTargetId(TargetType.VIDEO, v.getId());
        double hours = Math.max(0, Duration.between(v.getCreatedAt(), now).toHours());
        return (v.getViewCount() + 3.0 * likes + 5.0 * comments + 1) / Math.pow(hours + 2, 1.5);
    }
}
