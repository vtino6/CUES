package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.web.bind.annotation.*;

import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/all")
    public List<User> getAllUsers() {
        return userService.findAll();
    }

    @GetMapping("/{id}")
    public Optional<User> getUserById(@PathVariable Long id) {
        return userService.findById(id);
    }

    @GetMapping("/username/{username}")
    public Optional<User> getUserByUsername(@PathVariable String username) {
        return userService.findByUsername(username);
    }

    @GetMapping("/email/{email}")
    public Optional<User> getUserByEmail(@PathVariable String email) {
        return userService.findByEmail(email);
    }

    @PostMapping("/add")
    public User addUser(@RequestBody User user) {
        // Password will be hashed automatically in UserService.save()
        return userService.save(user);
    }

    @PostMapping("/add-with-password")
    public User addUserWithPassword(@RequestBody UserRegistrationRequest request) {
        // Create user and hash password explicitly
        User user = new User();
        user.setName(request.getName());
        user.setLast(request.getLast());
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        return userService.saveWithPassword(request.getPassword(), user);
    }

    @PutMapping("/update/{id}")
    public User updateUser(@PathVariable Long id, @RequestBody User updatedUser) {
        updatedUser.setId(id);
        return userService.save(updatedUser);
    }

    @DeleteMapping("/delete/{id}")
    public void deleteUser(@PathVariable Long id) {
        userService.deleteById(id);
    }

    // Role assignment endpoints
    @PutMapping("/{userId}/roles")
    public User assignRoles(@PathVariable Long userId, @RequestBody RoleAssignmentRequest request) {
        return userService.assignRoles(userId, request.getRoleIds());
    }

    @PostMapping("/{userId}/roles/{roleId}")
    public User addRole(@PathVariable Long userId, @PathVariable Long roleId) {
        return userService.addRole(userId, roleId);
    }

    @DeleteMapping("/{userId}/roles/{roleId}")
    public User removeRole(@PathVariable Long userId, @PathVariable Long roleId) {
        return userService.removeRole(userId, roleId);
    }

    @GetMapping("/{userId}/roles")
    public java.util.Set<com.valentino.rehearsalmanager.model.Role> getUserRoles(@PathVariable Long userId) {
        return userService.getUserRoles(userId);
    }

    // Get all users with ACTOR role (replaces /actors/all endpoint)
    @GetMapping("/actors")
    public List<User> getActors() {
        return userService.findAll().stream()
            .filter(user -> user.hasRole("ACTOR"))
            .collect(java.util.stream.Collectors.toList());
    }

    // Get user by ID if they have ACTOR role (replaces /actors/{id} endpoint)
    @GetMapping("/actors/{id}")
    public Optional<User> getActorById(@PathVariable Long id) {
        Optional<User> user = userService.findById(id);
        if (user.isPresent() && user.get().hasRole("ACTOR")) {
            return user;
        }
        return Optional.empty();
    }

    // Inner class for role assignment request
    public static class RoleAssignmentRequest {
        private java.util.Set<Long> roleIds;

        public java.util.Set<Long> getRoleIds() { return roleIds; }
        public void setRoleIds(java.util.Set<Long> roleIds) { this.roleIds = roleIds; }
    }

    // Inner class for registration request
    public static class UserRegistrationRequest {
        private String name;
        private String last;
        private String username;
        private String password;
        private String email;

        // Getters and setters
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

