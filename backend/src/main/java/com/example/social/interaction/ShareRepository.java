package com.example.social.interaction;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ShareRepository extends JpaRepository<Share, Long> {
    long countByTargetTypeAndTargetId(TargetType type, Long targetId);
    void deleteByTargetTypeAndTargetId(TargetType type, Long targetId);
}
