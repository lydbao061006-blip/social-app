package com.example.social.user;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    private String displayName;
    private String avatarUrl;

    @Column(length = 255)
    private String website;

    @Column(length = 500)
    private String bio;

    private boolean privateAccount = false;
    private boolean showLiked = false;
    private boolean allowRepost = true;
    private boolean notifyLike = true;
    private boolean notifyComment = true;
    private boolean notifyShare = true;
    private boolean notifyFollow = true;

    private LocalDateTime createdAt = LocalDateTime.now();
}
