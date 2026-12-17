package com.example.social.interaction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    long countByTargetTypeAndTargetId(TargetType type, Long targetId);
    Page<Comment> findByTargetTypeAndTargetIdOrderByCreatedAtDesc(TargetType type, Long targetId, Pageable pageable);
    void deleteByTargetTypeAndTargetId(TargetType type, Long targetId);
    java.util.List<Comment> findByParentId(Long parentId);
}
