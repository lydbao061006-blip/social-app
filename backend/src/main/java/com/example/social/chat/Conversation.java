package com.example.social.chat;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "conversations")
@Getter @Setter @NoArgsConstructor
public class Conversation {

    public enum Type { PRIVATE, GROUP }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private Type type = Type.PRIVATE;

    private String name;   // ten nhom (neu GROUP)
    private LocalDateTime createdAt = LocalDateTime.now();
}
