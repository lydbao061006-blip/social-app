package com.example.social.note;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Ghi chu ngan (toi da 280 ky tu), tu het han sau 24 gio. Moi nguoi chi co 1 ghi chu hien tai. */
@Entity
@Table(name = "notes")
@Getter @Setter @NoArgsConstructor
public class Note {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @Column(length = 280)
    private String content;

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime expiresAt;
}
