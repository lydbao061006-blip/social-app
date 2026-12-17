package com.example.social.video;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface VideoRepository extends JpaRepository<Video, Long> {
    List<Video> findTop100ByStatusAndPrivateVideoFalseOrderByCreatedAtDesc(Video.Status status);
    Page<Video> findByUserIdAndStatusAndPrivateVideoFalseOrderByCreatedAtDesc(Long userId, Video.Status status, Pageable pageable);
    Page<Video> findByUserIdAndStatusAndPrivateVideoTrueOrderByCreatedAtDesc(Long userId, Video.Status status, Pageable pageable);

    /** Tong luot xem cac video cong khai cua mot user. */
    @Query("select coalesce(sum(v.viewCount), 0L) from Video v where v.userId = :uid and v.privateVideo = false")
    long sumPublicViewsByUser(@Param("uid") Long uid);

    @Modifying(clearAutomatically = true)
    @Query("update Video v set v.viewCount = v.viewCount + 1 where v.id = :id")
    void incrementView(@Param("id") Long id);
}
