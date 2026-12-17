package com.example.social.chat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    @Query("""
            select c from Conversation c
            where c.type = :type
              and c.id in (select m.conversationId from ConversationMember m where m.userId = :a)
              and c.id in (select m.conversationId from ConversationMember m where m.userId = :b)
            """)
    Optional<Conversation> findPrivateBetween(@Param("a") Long a, @Param("b") Long b,
                                              @Param("type") Conversation.Type type);
}
