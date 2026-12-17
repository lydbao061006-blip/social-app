package com.example.social.interaction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.Optional;

public interface SaveRepository extends JpaRepository<Save, Long> {
    Optional<Save> findByUserIdAndTargetTypeAndTargetId(Long userId, TargetType type, Long targetId);
    boolean existsByUserIdAndTargetTypeAndTargetId(Long userId, TargetType type, Long targetId);
    void deleteByTargetTypeAndTargetId(TargetType type, Long targetId);
    Page<Save> findByUserIdAndTargetTypeInOrderByCreatedAtDesc(Long userId, Collection<TargetType> types, Pageable pageable);
}
