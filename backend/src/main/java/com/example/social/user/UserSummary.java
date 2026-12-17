package com.example.social.user;

public record UserSummary(Long id, String username, String displayName, String avatarUrl) {
    public static UserSummary from(User u) {
        return new UserSummary(u.getId(), u.getUsername(), u.getDisplayName(), u.getAvatarUrl());
    }
}
