package com.example.social.chat;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "messages")
@Getter @Setter @NoArgsConstructor
public class Message {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long conversationId;
    private Long senderId;

    @Column(columnDefinition = "TEXT")
    private String content;

    private String type = "TEXT";   // TEXT, IMAGE, VIDEO
    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime readAt;
}
