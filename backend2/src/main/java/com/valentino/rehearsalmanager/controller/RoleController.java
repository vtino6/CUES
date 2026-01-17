package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.web.bind.annotation.*;

import com.valentino.rehearsalmanager.model.Role;
import com.valentino.rehearsalmanager.service.RoleService;

@RestController
@RequestMapping("/roles")
public class RoleController {

    private final RoleService roleService;

    public RoleController(RoleService roleService) {
        this.roleService = roleService;
    }

    @GetMapping("/all")
    public List<Role> getAllRoles() {
        return roleService.findAll();
    }

    @GetMapping("/{id}")
    public Optional<Role> getRoleById(@PathVariable Long id) {
        return roleService.findById(id);
    }

    @GetMapping("/name/{name}")
    public Optional<Role> getRoleByName(@PathVariable String name) {
        return roleService.findByName(name);
    }

    @PostMapping("/add")
    public Role addRole(@RequestBody Role role) {
        return roleService.save(role);
    }

    @PostMapping("/add-with-privileges")
    public Role addRoleWithPrivileges(@RequestBody RoleRequest request) {
        return roleService.createRoleWithPrivileges(
            request.getName(),
            request.getDescription(),
            request.getPrivileges()
        );
    }

    @PutMapping("/update/{id}")
    public Role updateRole(@PathVariable Long id, @RequestBody Role updatedRole) {
        updatedRole.setId(id);
        return roleService.save(updatedRole);
    }

    @PutMapping("/{id}/add-privilege")
    public Role addPrivilege(@PathVariable Long id, @RequestBody PrivilegeRequest request) {
        return roleService.addPrivilege(id, request.getPrivilege());
    }

    @PutMapping("/{id}/remove-privilege")
    public Role removePrivilege(@PathVariable Long id, @RequestBody PrivilegeRequest request) {
        return roleService.removePrivilege(id, request.getPrivilege());
    }

    @DeleteMapping("/delete/{id}")
    public void deleteRole(@PathVariable Long id) {
        roleService.deleteById(id);
    }

    // Inner classes for request bodies
    public static class RoleRequest {
        private String name;
        private String description;
        private Set<String> privileges;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }

        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }

        public Set<String> getPrivileges() { return privileges; }
        public void setPrivileges(Set<String> privileges) { this.privileges = privileges; }
    }

    public static class PrivilegeRequest {
        private String privilege;

        public String getPrivilege() { return privilege; }
        public void setPrivilege(String privilege) { this.privilege = privilege; }
    }
}





