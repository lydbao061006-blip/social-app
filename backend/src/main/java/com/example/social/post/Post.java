package com.example.social.post;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "posts")
@Getter @Setter @NoArgsConstructor
public class Post {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @Column(columnDefinition = "TEXT")
    private String content;

    private String imageUrl;

    /** Neu khac null: day la bai dang lai (repost) cua bai viet goc co id nay. */
    private Long repostOfId;

    /** Neu khac null: day la bai dang lai cua video co id nay. */
    private Long repostVideoId;
    private LocalDateTime createdAt = LocalDateTime.now();
}
