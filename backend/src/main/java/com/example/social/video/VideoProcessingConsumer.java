package com.example.social.video;

import com.example.social.media.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

/**
 * Xu ly video o nen (tao thumbnail bang FFmpeg).
 * Hien dung Spring Event + @Async cho don gian. Khi can scale, thay bang Kafka/RabbitMQ consumer:
 * chi can doi cho publishEvent(...) trong VideoService thanh gui message.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class VideoProcessingConsumer {

    public record VideoUploadedEvent(Long videoId, Path file) {}

    private final VideoRepository videoRepository;
    private final StorageService storageService;

    @Async
    @EventListener
    public void handle(VideoUploadedEvent event) {
        Video video = videoRepository.findById(event.videoId()).orElse(null);
        Path thumb = null;
        try {
            if (video == null) return;
            thumb = Files.createTempFile("thumb-", ".jpg");
            if (extractThumbnail(event.file(), thumb)) {
                video.setThumbnailUrl(storageService.uploadFile(thumb, "thumbnails", "image/jpeg", ".jpg"));
            }
            video.setStatus(Video.Status.READY);
            videoRepository.save(video);
            log.info("Video {} xu ly xong", video.getId());
        } catch (Exception e) {
            log.error("Xu ly video {} that bai", event.videoId(), e);
            if (video != null) {
                video.setStatus(Video.Status.FAILED);
                videoRepository.save(video);
            }
        } finally {
            deleteQuietly(event.file());
            deleteQuietly(thumb);
        }
    }

    /** @return true neu tao duoc anh. Khong co FFmpeg thi bo qua (video van phat duoc). */
    private boolean extractThumbnail(Path video, Path out) {
        try {
            Process p = new ProcessBuilder("ffmpeg", "-y", "-ss", "00:00:00.5", "-i", video.toString(),
                    "-frames:v", "1", "-vf", "scale=480:-2", out.toString())
                    .redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .start();
            if (!p.waitFor(60, TimeUnit.SECONDS)) {
                p.destroyForcibly();
                return false;
            }
            return p.exitValue() == 0 && Files.size(out) > 0;
        } catch (IOException e) {
            log.warn("Khong chay duoc ffmpeg ({}). Bo qua thumbnail.", e.getMessage());
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private void deleteQuietly(Path p) {
        if (p == null) return;
        try { Files.deleteIfExists(p); } catch (IOException ignored) {}
    }
}
