package com.example.social.interaction;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Bai viet / video ma nguoi dung da luu. */
@Entity(name = "SavedItem")
@Table(name = "saves")
@Getter @Setter @NoArgsConstructor
public class Save {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @Enumerated(EnumType.STRING)
    private TargetType targetType;

    private Long targetId;
    private LocalDateTime createdAt = LocalDateTime.now();
}
