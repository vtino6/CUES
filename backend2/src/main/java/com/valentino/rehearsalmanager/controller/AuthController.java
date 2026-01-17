package com.valentino.rehearsalmanager.controller;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.valentino.rehearsalmanager.model.Role;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.UserService;
import com.valentino.rehearsalmanager.util.JwtUtil;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserService userService;
    private final JwtUtil jwtUtil;

    public AuthController(UserService userService, JwtUtil jwtUtil) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
    }

    @PostMapping("/login")
    @Transactional(readOnly = true)
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            // Find user by username
            User user = userService.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));

            // Verify password
            if (!userService.verifyPassword(request.getPassword(), user.getPasswordHash())) {
                return ResponseEntity.status(401).body(Map.of("error", "Invalid username or password"));
            }

            // Generate JWT token
            String token = jwtUtil.generateToken(user.getUsername(), user.getId());

            // Get user roles and privileges
            Set<Role> roles = user.getRoles();
            Set<String> roleNames = roles.stream()
                .map(Role::getName)
                .collect(Collectors.toSet());
            
            Set<String> privileges = user.getAllPrivileges();

            // Build user map
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", user.getId());
            userMap.put("username", user.getUsername());
            userMap.put("name", user.getName());
            userMap.put("last", user.getLast());
            userMap.put("email", user.getEmail());
            userMap.put("phone", user.getPhone()); // Phone is now on User

            // Build response
            Map<String, Object> response = new HashMap<>();
            response.put("token", token);
            response.put("user", userMap);
            response.put("roles", roleNames);
            response.put("privileges", privileges);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid username or password"));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody UserRegistrationRequest request) {
        try {
            // Check if username already exists
            if (userService.findByUsername(request.getUsername()).isPresent()) {
                return ResponseEntity.status(400).body(Map.of("error", "Username already exists"));
            }

            // Check if email already exists
            if (userService.findByEmail(request.getEmail()).isPresent()) {
                return ResponseEntity.status(400).body(Map.of("error", "Email already exists"));
            }

            // Create new user
            User user = new User();
            user.setName(request.getName());
            user.setLast(request.getLast());
            user.setUsername(request.getUsername());
            user.setEmail(request.getEmail());
            
            // Save with password hashing
            User savedUser = userService.saveWithPassword(request.getPassword(), user);

            // Generate JWT token
            String token = jwtUtil.generateToken(savedUser.getUsername(), savedUser.getId());

            // Build response
            Map<String, Object> response = new HashMap<>();
            response.put("token", token);
            response.put("user", Map.of(
                "id", savedUser.getId(),
                "username", savedUser.getUsername(),
                "name", savedUser.getName(),
                "last", savedUser.getLast(),
                "email", savedUser.getEmail()
            ));
            response.put("roles", Set.of());
            response.put("privileges", Set.of());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/me")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getCurrentUser(@RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.substring(7); // Remove "Bearer " prefix
            String username = jwtUtil.extractUsername(token);
            
            User user = userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

            Set<String> roleNames = user.getRoles().stream()
                .map(Role::getName)
                .collect(Collectors.toSet());
            
            Set<String> privileges = user.getAllPrivileges();

            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", user.getId());
            userMap.put("username", user.getUsername());
            userMap.put("name", user.getName());
            userMap.put("last", user.getLast());
            userMap.put("email", user.getEmail());
            userMap.put("phone", user.getPhone()); // Phone is now on User

            Map<String, Object> response = new HashMap<>();
            response.put("user", userMap);
            response.put("roles", roleNames);
            response.put("privileges", privileges);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid token"));
        }
    }

    // Inner classes for request bodies
    public static class LoginRequest {
        private String username;
        private String password;

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }

        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class UserRegistrationRequest {
        private String name;
        private String last;
        private String username;
        private String password;
        private String email;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getLast() { return last; }
        public void setLast(String last) { this.last = last; }

        public String getUsername() { return username; }
        public void setUsername(String username) { this.username = username; }

        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
    }
}

