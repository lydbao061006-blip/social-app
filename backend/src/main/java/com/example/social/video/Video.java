package com.example.social.video;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "videos")
@Getter @Setter @NoArgsConstructor
public class Video {

    public enum Status { PROCESSING, READY, FAILED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String videoUrl;
    private String thumbnailUrl;

    @Column(length = 500)
    private String caption;

    private long viewCount = 0;

    /** Video rieng tu: chi chu so huu xem duoc, khong len feed. */
    @Column(name = "is_private")
    private boolean privateVideo = false;

    @Enumerated(EnumType.STRING)
    private Status status = Status.PROCESSING;

    private LocalDateTime createdAt = LocalDateTime.now();
}
