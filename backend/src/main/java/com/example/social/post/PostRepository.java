package com.example.social.post;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;

public interface PostRepository extends JpaRepository<Post, Long> {
    long countByRepostOfId(Long repostOfId);
    boolean existsByUserIdAndRepostVideoId(Long userId, Long repostVideoId);
    Page<Post> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
    Page<Post> findByUserIdInOrderByCreatedAtDesc(Collection<Long> userIds, Pageable pageable);
}
