package com.example.social.interaction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

public interface LikeRepository extends JpaRepository<Like, Long> {
    Optional<Like> findByUserIdAndTargetTypeAndTargetId(Long userId, TargetType type, Long targetId);
    boolean existsByUserIdAndTargetTypeAndTargetId(Long userId, TargetType type, Long targetId);
    long countByTargetTypeAndTargetId(TargetType type, Long targetId);
    void deleteByTargetTypeAndTargetId(TargetType type, Long targetId);

    /** Tong luot thich ma cac bai viet + video cua user nhan duoc. */
    @Query("select count(l) from PostLike l where "
            + "(l.targetType = com.example.social.interaction.TargetType.POST and l.targetId in (select p.id from Post p where p.userId = :uid)) "
            + "or (l.targetType = com.example.social.interaction.TargetType.VIDEO and l.targetId in (select v.id from Video v where v.userId = :uid))")
    long countLikesReceivedBy(@Param("uid") Long uid);
    Page<Like> findByUserIdAndTargetTypeInOrderByCreatedAtDesc(Long userId, Collection<TargetType> types, Pageable pageable);
}
