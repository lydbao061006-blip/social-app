package com.example.social.config;

import io.minio.MinioClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

public class StorageConfig {

    /** Che do local: phuc vu file trong thu muc uploads/ tai URL /files/** (ho tro tua video qua Range). */
    @Configuration
    @ConditionalOnProperty(name = "app.storage.type", havingValue = "local", matchIfMissing = true)
    public static class LocalFiles implements WebMvcConfigurer {
        @Value("${app.storage.local-dir:./uploads}")
        private String dir;

        @Override
        public void addResourceHandlers(ResourceHandlerRegistry registry) {
            String location = Path.of(dir).toAbsolutePath().normalize().toUri().toString();
            if (!location.endsWith("/")) location += "/";
            registry.addResourceHandler("/files/**").addResourceLocations(location);
        }
    }

    /** Che do minio: tao MinioClient. */
    @Configuration
    @ConditionalOnProperty(name = "app.storage.type", havingValue = "minio")
    public static class Minio {
        @Bean
        public MinioClient minioClient(@Value("${app.minio.endpoint}") String endpoint,
                                       @Value("${app.minio.access-key}") String accessKey,
                                       @Value("${app.minio.secret-key}") String secretKey) {
            return MinioClient.builder().endpoint(endpoint).credentials(accessKey, secretKey).build();
        }
    }
}
