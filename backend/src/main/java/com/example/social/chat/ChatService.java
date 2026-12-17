package com.example.social.chat;

import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.user.UserSummary;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ChatService {

    public record MessageRequest(String receiverUsername, String content, String type) {}

    public record MessageDto(Long id, Long conversationId, Long senderId, String senderUsername,
                             String content, String type, LocalDateTime createdAt, LocalDateTime readAt) {}

    public record ConversationDto(Long id, UserSummary partner, String lastMessage, LocalDateTime lastMessageAt,
                                  long unread, boolean online) {}

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final PresenceService presenceService;

    private User user(String username) {
        return userRepository.findByUsername(username).orElseThrow(() -> new NoSuchElementException("Nguoi dung khong ton tai"));
    }

    private void requireMember(Long conversationId, Long userId) {
        if (!memberRepository.existsByConversationIdAndUserId(conversationId, userId)) {
            throw new AccessDeniedException("Ban khong thuoc cuoc tro chuyen nay");
        }
    }

    @Transactional
    public MessageDto send(String senderUsername, MessageRequest req) {
        if (req.content() == null || req.content().isBlank()) throw new IllegalArgumentException("Tin nhan trong");
        User sender = user(senderUsername);
        User receiver = user(req.receiverUsername());
        if (sender.getId().equals(receiver.getId())) throw new IllegalArgumentException("Khong the nhan cho chinh minh");

        Conversation conv = findOrCreatePrivate(sender.getId(), receiver.getId());
        Message m = new Message();
        m.setConversationId(conv.getId());
        m.setSenderId(sender.getId());
        m.setContent(req.content().trim());
        m.setType(req.type() == null || req.type().isBlank() ? "TEXT" : req.type());
        messageRepository.save(m);
        return toDto(m, senderUsername);
    }

    @Transactional
    public ConversationDto openWith(String me, String otherUsername) {
        User a = user(me);
        User b = user(otherUsername);
        if (a.getId().equals(b.getId())) throw new IllegalArgumentException("Khong the nhan cho chinh minh");
        Conversation c = findOrCreatePrivate(a.getId(), b.getId());
        return toConversationDto(c, a.getId());
    }

    public List<ConversationDto> listConversations(String username) {
        Long meId = user(username).getId();
        return memberRepository.findByUserId(meId).stream()
                .map(m -> conversationRepository.findById(m.getConversationId()).orElse(null))
                .filter(Objects::nonNull)
                .map(c -> toConversationDto(c, meId))
                .sorted(Comparator.comparing(ConversationDto::lastMessageAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Transactional
    public Page<MessageDto> getMessages(String username, Long conversationId, int page, int size) {
        Long meId = user(username).getId();
        requireMember(conversationId, meId);
        messageRepository.markRead(conversationId, meId, LocalDateTime.now());
        Map<Long, String> names = new HashMap<>();
        return messageRepository.findByConversationIdOrderByCreatedAtDesc(conversationId, PageRequest.of(page, size))
                .map(m -> toDto(m, names.computeIfAbsent(m.getSenderId(), this::usernameOf)));
    }

    @Transactional
    public void markRead(String username, Long conversationId) {
        Long meId = user(username).getId();
        requireMember(conversationId, meId);
        messageRepository.markRead(conversationId, meId, LocalDateTime.now());
    }

    public boolean isOnline(String username) {
        return presenceService.isOnline(username);
    }

    // ---------- helpers ----------
    private Conversation findOrCreatePrivate(Long a, Long b) {
        return conversationRepository.findPrivateBetween(a, b, Conversation.Type.PRIVATE).orElseGet(() -> {
            Conversation c = new Conversation();
            c.setType(Conversation.Type.PRIVATE);
            conversationRepository.save(c);
            for (Long uid : List.of(a, b)) {
                ConversationMember m = new ConversationMember();
                m.setConversationId(c.getId());
                m.setUserId(uid);
                memberRepository.save(m);
            }
            return c;
        });
    }

    private ConversationDto toConversationDto(Conversation c, Long meId) {
        User partner = memberRepository.findByConversationId(c.getId()).stream()
                .map(ConversationMember::getUserId)
                .filter(id -> !id.equals(meId))
                .findFirst()
                .flatMap(userRepository::findById)
                .orElse(null);
        Optional<Message> last = messageRepository.findFirstByConversationIdOrderByCreatedAtDesc(c.getId());
        return new ConversationDto(
                c.getId(),
                partner == null ? null : UserSummary.from(partner),
                last.map(Message::getContent).orElse(null),
                last.map(Message::getCreatedAt).orElse(null),
                messageRepository.countByConversationIdAndSenderIdNotAndReadAtIsNull(c.getId(), meId),
                partner != null && presenceService.isOnline(partner.getUsername()));
    }

    private String usernameOf(Long userId) {
        return userRepository.findById(userId).map(User::getUsername).orElse("?");
    }

    private MessageDto toDto(Message m, String senderUsername) {
        return new MessageDto(m.getId(), m.getConversationId(), m.getSenderId(), senderUsername,
                m.getContent(), m.getType(), m.getCreatedAt(), m.getReadAt());
    }
}
