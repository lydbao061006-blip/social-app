package com.example.social.media;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaController {

    private final StorageService storageService;

    /** Upload anh (avatar, anh bai viet). Video di qua /api/videos. */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> upload(@RequestParam("file") MultipartFile file,
                                      @RequestParam(defaultValue = "images") String folder) {
        String type = file.getContentType();
        if (file.isEmpty() || type == null || !type.startsWith("image/")) {
            throw new IllegalArgumentException("Chi chap nhan file anh");
        }
        String safeFolder = folder.replaceAll("[^a-zA-Z0-9_-]", "");
        return Map.of("url", storageService.upload(file, safeFolder.isEmpty() ? "images" : safeFolder));
    }
}
