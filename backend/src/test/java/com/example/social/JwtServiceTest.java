package com.example.social;

import com.example.social.auth.JwtService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private final JwtService jwt = new JwtService("test-secret-test-secret-test-secret-1234", 60_000);

    @Test
    void generateAndParse() {
        String token = jwt.generate("alice");
        assertTrue(jwt.isValid(token));
        assertEquals("alice", jwt.extractUsername(token));
    }

    @Test
    void rejectGarbage() {
        assertFalse(jwt.isValid("khong.phai.token"));
    }
}
