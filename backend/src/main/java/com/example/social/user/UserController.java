package com.example.social.user;

import com.example.social.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    public record UpdateProfileRequest(String displayName, String bio, String avatarUrl, String website) {}

    public record ChangePasswordRequest(String currentPassword, String newPassword) {}

    private final UserService userService;

    @GetMapping("/me")
    public UserService.UserProfileDto me(Principal p) {
        return userService.profile(p.getName(), p.getName());
    }

    @PutMapping("/me")
    public UserService.UserProfileDto update(@RequestBody UpdateProfileRequest req, Principal p) {
        return userService.updateProfile(p.getName(), req.displayName(), req.bio(), req.avatarUrl(), req.website());
    }

    @GetMapping("/me/settings")
    public UserService.SettingsDto settings(Principal p) {
        return userService.settings(p.getName());
    }

    @PutMapping("/me/settings")
    public UserService.SettingsDto updateSettings(@RequestBody UserService.SettingsUpdate req, Principal p) {
        return userService.updateSettings(p.getName(), req);
    }

    @PostMapping("/me/password")
    public ApiResponse<Void> changePassword(@RequestBody ChangePasswordRequest req, Principal p) {
        userService.changePassword(p.getName(), req.currentPassword(), req.newPassword());
        return ApiResponse.message("Da doi mat khau");
    }

    @GetMapping("/search")
    public List<UserSummary> search(@RequestParam String q) {
        return userService.search(q);
    }

    @GetMapping("/{username}")
    public UserService.UserProfileDto profile(@PathVariable String username, Principal p) {
        return userService.profile(username, p.getName());
    }

    @PostMapping("/{username}/follow")
    public ApiResponse<Void> follow(@PathVariable String username, Principal p) {
        userService.follow(p.getName(), username);
        return ApiResponse.message("Da theo doi");
    }

    @DeleteMapping("/{username}/follow")
    public ApiResponse<Void> unfollow(@PathVariable String username, Principal p) {
        userService.unfollow(p.getName(), username);
        return ApiResponse.message("Da bo theo doi");
    }
}
