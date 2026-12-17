package com.example.social.media;

import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;

/** Luu file. Mac dinh LocalStorageService (thu muc uploads/). Doi app.storage.type=minio de dung MinIO/S3. */
public interface StorageService {

    /** Upload file tu request, tra ve URL de trinh duyet truy cap. */
    String upload(MultipartFile file, String folder);

    /** Upload file tren o dia (vd thumbnail do FFmpeg tao). */
    String uploadFile(Path path, String folder, String contentType, String ext);

    /** Lay phan mo rong an toan (".mp4"), khong hop le thi tra chuoi rong. */
    static String extension(String filename) {
        if (filename == null) return "";
        int i = filename.lastIndexOf('.');
        if (i < 0) return "";
        String ext = filename.substring(i).toLowerCase();
        return ext.matches("^\\.[a-z0-9]{1,8}$") ? ext : "";
    }
}
