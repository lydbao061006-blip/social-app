package com.example.social.note;

import com.example.social.user.FollowRepository;
import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.user.UserSummary;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class NoteService {

    public record CreateNoteRequest(String content) {}

    public record NoteDto(Long id, UserSummary author, String content, LocalDateTime createdAt,
                          LocalDateTime expiresAt, boolean mine) {}

    private static final int MAX_LEN = 280;
    private static final long TTL_HOURS = 24;

    private final NoteRepository noteRepository;
    private final UserRepository userRepository;
    private final FollowRepository followRepository;

    private User user(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
    }

    /** Dang ghi chu moi: thay the ghi chu cu cua chinh minh. */
    @Transactional
    public NoteDto create(String username, CreateNoteRequest req) {
        String text = req.content() == null ? "" : req.content().trim();
        if (text.isEmpty()) throw new IllegalArgumentException("Ghi chu khong duoc de trong");
        if (text.length() > MAX_LEN) throw new IllegalArgumentException("Ghi chu toi da " + MAX_LEN + " ky tu");
        User me = user(username);
        noteRepository.deleteByUserId(me.getId());
        noteRepository.flush();
        Note n = new Note();
        n.setUserId(me.getId());
        n.setContent(text);
        n.setExpiresAt(LocalDateTime.now().plusHours(TTL_HOURS));
        noteRepository.save(n);
        return toDto(n, me, me.getId());
    }

    @Transactional
    public void deleteMine(String username) {
        noteRepository.deleteByUserId(user(username).getId());
    }

    /** Ghi chu con han cua minh va nhung nguoi minh theo doi (cua minh dung dau). */
    public List<NoteDto> list(String username) {
        User me = user(username);
        List<Long> ids = new ArrayList<>(followRepository.findFollowingIds(me.getId()));
        ids.add(me.getId());
        return noteRepository.findByUserIdInAndExpiresAtAfterOrderByCreatedAtDesc(ids, LocalDateTime.now())
                .stream()
                .map(n -> toDto(n, userRepository.findById(n.getUserId()).orElse(null), me.getId()))
                .sorted((a, b) -> Boolean.compare(b.mine(), a.mine()))
                .toList();
    }

    @Scheduled(fixedDelay = 3_600_000)
    @Transactional
    public void purgeExpired() {
        noteRepository.deleteByExpiresAtBefore(LocalDateTime.now());
    }

    private NoteDto toDto(Note n, User author, Long viewerId) {
        return new NoteDto(n.getId(), author == null ? null : UserSummary.from(author), n.getContent(),
                n.getCreatedAt(), n.getExpiresAt(), n.getUserId().equals(viewerId));
    }
}
