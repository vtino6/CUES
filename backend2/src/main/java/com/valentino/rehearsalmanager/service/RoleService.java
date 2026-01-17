package com.valentino.rehearsalmanager.service;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.model.Role;
import com.valentino.rehearsalmanager.repository.RoleRepository;

@Service
public class RoleService {

    private final RoleRepository roleRepository;

    public RoleService(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    public List<Role> findAll() {
        return roleRepository.findAll();
    }

    public Optional<Role> findById(Long id) {
        return roleRepository.findById(id);
    }

    public Optional<Role> findByName(String name) {
        return roleRepository.findByName(name);
    }

    public Role save(Role role) {
        // Check if role name already exists (for new roles or name changes)
        if (role.getId() == null || role.getId() == 0) {
            // New role - check if name exists
            if (roleRepository.existsByName(role.getName())) {
                throw new IllegalStateException("Role with name '" + role.getName() + "' already exists.");
            }
        } else {
            // Updating existing role - check if new name conflicts with another role
            Optional<Role> existingRole = roleRepository.findByName(role.getName());
            if (existingRole.isPresent() && !existingRole.get().getId().equals(role.getId())) {
                throw new IllegalStateException("Role with name '" + role.getName() + "' already exists.");
            }
        }
        return roleRepository.save(role);
    }

    @Transactional
    public Role addPrivilege(Long roleId, String privilege) {
        Role role = roleRepository.findById(roleId)
            .orElseThrow(() -> new IllegalArgumentException("Role not found with id: " + roleId));
        role.addPrivilege(privilege);
        return roleRepository.save(role);
    }

    @Transactional
    public Role removePrivilege(Long roleId, String privilege) {
        Role role = roleRepository.findById(roleId)
            .orElseThrow(() -> new IllegalArgumentException("Role not found with id: " + roleId));
        role.removePrivilege(privilege);
        return roleRepository.save(role);
    }

    public void deleteById(Long id) {
        Role role = roleRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Role not found with id: " + id));

        // Check if role is assigned to any users
        if (!role.getUsers().isEmpty()) {
            throw new IllegalStateException("Cannot delete role '" + role.getName() + 
                "' because it is assigned to " + role.getUsers().size() + " user(s). " +
                "Please remove the role from all users first.");
        }

        roleRepository.delete(role);
    }

    public Role createRoleWithPrivileges(String name, String description, Set<String> privileges) {
        Role role = new Role(name, description, privileges);
        return save(role);
    }
}





