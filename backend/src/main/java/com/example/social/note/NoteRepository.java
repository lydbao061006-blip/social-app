package com.example.social.note;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface NoteRepository extends JpaRepository<Note, Long> {
    List<Note> findByUserIdInAndExpiresAtAfterOrderByCreatedAtDesc(Collection<Long> userIds, LocalDateTime now);
    void deleteByUserId(Long userId);
    void deleteByExpiresAtBefore(LocalDateTime time);
}
