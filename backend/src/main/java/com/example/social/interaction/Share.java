package com.example.social.interaction;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "shares")
@Getter @Setter @NoArgsConstructor
public class Share {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @Enumerated(EnumType.STRING)
    private TargetType targetType;

    private Long targetId;
    private LocalDateTime createdAt = LocalDateTime.now();
}
