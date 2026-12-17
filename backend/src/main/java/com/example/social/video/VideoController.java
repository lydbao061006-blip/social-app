package com.example.social.video;

import com.example.social.common.dto.ApiResponse;
import com.example.social.common.util.PageUtil;
import com.example.social.post.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.Principal;

@RestController
@RequestMapping("/api/videos")
@RequiredArgsConstructor
public class VideoController {

    private final VideoService videoService;
    private final PostService postService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VideoService.VideoDto upload(@RequestParam("file") MultipartFile file,
                                        @RequestParam(defaultValue = "") String caption,
                                        @RequestParam(name = "private", defaultValue = "false") boolean priv,
                                        Principal p) throws IOException {
        return videoService.upload(p.getName(), file, caption, priv);
    }

    @GetMapping("/private")
    public Page<VideoService.VideoDto> myPrivate(@RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "12") int size, Principal p) {
        return videoService.getMyPrivateVideos(p.getName(), PageUtil.page(page), PageUtil.size(size));
    }

    public record PrivacyRequest(boolean isPrivate) {}

    @PutMapping("/{id}/privacy")
    public VideoService.VideoDto privacy(@PathVariable Long id, @RequestBody PrivacyRequest req, Principal p) {
        return videoService.setPrivacy(p.getName(), id, req.isPrivate());
    }

    @GetMapping("/{id}")
    public VideoService.VideoDto get(@PathVariable Long id, Principal p) {
        return videoService.get(id, p.getName());
    }

    @GetMapping("/user/{username}")
    public Page<VideoService.VideoDto> byUser(@PathVariable String username,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "12") int size, Principal p) {
        return videoService.getUserVideos(username, p.getName(), PageUtil.page(page), PageUtil.size(size));
    }

    /** Dang lai video len trang ca nhan cua minh (tao mot bai dang tro toi video). */
    @PostMapping("/{id}/repost")
    public PostService.PostDto repost(@PathVariable Long id,
                                      @RequestBody(required = false) PostService.RepostRequest req, Principal p) {
        return postService.repostVideo(p.getName(), id, req);
    }

    @PostMapping("/{id}/view")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void view(@PathVariable Long id) {
        videoService.increaseView(id);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id, Principal p) {
        videoService.delete(p.getName(), id);
        return ApiResponse.message("Da xoa video");
    }
}
