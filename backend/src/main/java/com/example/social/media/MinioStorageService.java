package com.example.social.media;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.SetBucketPolicyArgs;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.storage.type", havingValue = "minio")
public class MinioStorageService implements StorageService {

    private final MinioClient minio;

    @Value("${app.minio.bucket}")
    private String bucket;

    @Value("${app.minio.public-url}")
    private String publicUrl;

    private volatile boolean ready = false;

    @PostConstruct
    void init() {
        try {
            ensureBucket();
        } catch (Exception e) {
            log.warn("MinIO chua san sang ({}). Se thu lai khi upload.", e.getMessage());
        }
    }

    private synchronized void ensureBucket() throws Exception {
        if (ready) return;
        if (!minio.bucketExists(BucketExistsArgs.builder().bucket(bucket).build())) {
            minio.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
        }
        String policy = """
                {"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},
                "Action":["s3:GetObject"],"Resource":["arn:aws:s3:::%s/*"]}]}
                """.formatted(bucket);
        minio.setBucketPolicy(SetBucketPolicyArgs.builder().bucket(bucket).config(policy).build());
        ready = true;
    }

    @Override
    public String upload(MultipartFile file, String folder) {
        try (InputStream in = file.getInputStream()) {
            return put(in, file.getSize(), folder, StorageService.extension(file.getOriginalFilename()), file.getContentType());
        } catch (Exception e) {
            throw new IllegalStateException("Upload that bai: " + e.getMessage(), e);
        }
    }

    @Override
    public String uploadFile(Path path, String folder, String contentType, String ext) {
        try (InputStream in = Files.newInputStream(path)) {
            return put(in, Files.size(path), folder, ext, contentType);
        } catch (Exception e) {
            throw new IllegalStateException("Upload that bai: " + e.getMessage(), e);
        }
    }

    private String put(InputStream in, long size, String folder, String ext, String contentType) throws Exception {
        ensureBucket();
        String objectName = folder + "/" + UUID.randomUUID() + ext;
        minio.putObject(PutObjectArgs.builder()
                .bucket(bucket).object(objectName)
                .stream(in, size, -1)
                .contentType(contentType == null ? "application/octet-stream" : contentType)
                .build());
        return publicUrl + "/" + bucket + "/" + objectName;
    }
}
