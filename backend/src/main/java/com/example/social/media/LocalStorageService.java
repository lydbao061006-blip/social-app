package com.example.social.media;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "app.storage.type", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    private final Path root;

    public LocalStorageService(@Value("${app.storage.local-dir:./uploads}") String dir) throws IOException {
        this.root = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    @Override
    public String upload(MultipartFile file, String folder) {
        try (InputStream in = file.getInputStream()) {
            return save(in, folder, StorageService.extension(file.getOriginalFilename()));
        } catch (IOException e) {
            throw new IllegalStateException("Upload that bai: " + e.getMessage(), e);
        }
    }

    @Override
    public String uploadFile(Path path, String folder, String contentType, String ext) {
        try (InputStream in = Files.newInputStream(path)) {
            return save(in, folder, ext);
        } catch (IOException e) {
            throw new IllegalStateException("Upload that bai: " + e.getMessage(), e);
        }
    }

    private String save(InputStream in, String folder, String ext) throws IOException {
        Path dir = root.resolve(folder).normalize();
        if (!dir.startsWith(root)) throw new IllegalArgumentException("Thu muc khong hop le");
        Files.createDirectories(dir);
        String name = UUID.randomUUID() + ext;
        Files.copy(in, dir.resolve(name));
        return "/files/" + folder + "/" + name;   // duoc phuc vu boi StorageConfig (/files/**)
    }
}
