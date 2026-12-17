package com.example.social.interaction;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

// "Like" la tu khoa trong HQL nen dat ten entity khac
@Entity(name = "PostLike")
@Table(name = "likes")
@Getter @Setter @NoArgsConstructor
public class Like {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @Enumerated(EnumType.STRING)
    private TargetType targetType;

    private Long targetId;
    private LocalDateTime createdAt = LocalDateTime.now();
}
