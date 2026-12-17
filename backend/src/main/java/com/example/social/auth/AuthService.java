package com.example.social.auth;

import com.example.social.user.User;
import com.example.social.user.UserRepository;
import com.example.social.user.UserSummary;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[a-zA-Z0-9_.]+$", message = "chi gom chu, so, _ va .") String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            String displayName) {}

    public record LoginRequest(@NotBlank String identifier, @NotBlank String password) {}

    public record AuthResponse(String token, UserSummary user) {}

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthResponse register(RegisterRequest req) {
        String username = req.username().toLowerCase();
        if (userRepository.existsByUsername(username)) throw new IllegalArgumentException("Ten dang nhap da ton tai");
        if (userRepository.existsByEmail(req.email().toLowerCase())) throw new IllegalArgumentException("Email da duoc su dung");

        User u = new User();
        u.setUsername(username);
        u.setEmail(req.email().toLowerCase());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setDisplayName(req.displayName() == null || req.displayName().isBlank() ? username : req.displayName());
        userRepository.save(u);
        return new AuthResponse(jwtService.generate(u.getUsername()), UserSummary.from(u));
    }

    public AuthResponse login(LoginRequest req) {
        String id = req.identifier().toLowerCase();
        User u = userRepository.findByUsernameOrEmail(id, id)
                .filter(x -> passwordEncoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new IllegalArgumentException("Sai tai khoan hoac mat khau"));
        return new AuthResponse(jwtService.generate(u.getUsername()), UserSummary.from(u));
    }
}
