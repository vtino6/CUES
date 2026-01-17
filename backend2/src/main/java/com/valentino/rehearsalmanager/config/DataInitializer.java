package com.valentino.rehearsalmanager.config;

import java.util.HashSet;
import java.util.Set;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.valentino.rehearsalmanager.model.Role;
import com.valentino.rehearsalmanager.repository.RoleRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;

    public DataInitializer(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        initializeDefaultRoles();
    }

    private void initializeDefaultRoles() {
        // Create ADMIN role if it doesn't exist
        if (!roleRepository.findByName("ADMIN").isPresent()) {
            Set<String> adminPrivileges = new HashSet<>();
            adminPrivileges.add("CREATE_USER");
            adminPrivileges.add("DELETE_USER");
            adminPrivileges.add("UPDATE_USER");
            adminPrivileges.add("VIEW_ALL_USERS");
            adminPrivileges.add("MANAGE_ROLES");
            adminPrivileges.add("ASSIGN_ROLES");
            adminPrivileges.add("CREATE_ACTOR");
            adminPrivileges.add("DELETE_ACTOR");
            adminPrivileges.add("UPDATE_ACTOR");
            adminPrivileges.add("VIEW_ALL_ACTORS");
            adminPrivileges.add("CREATE_PLAY");
            adminPrivileges.add("DELETE_PLAY");
            adminPrivileges.add("UPDATE_PLAY");
            adminPrivileges.add("CREATE_CHARACTER");
            adminPrivileges.add("DELETE_CHARACTER");
            adminPrivileges.add("UPDATE_CHARACTER");
            adminPrivileges.add("CREATE_REHEARSAL");
            adminPrivileges.add("DELETE_REHEARSAL");
            adminPrivileges.add("UPDATE_REHEARSAL");
            adminPrivileges.add("MANAGE_ASSIGNMENTS");
            adminPrivileges.add("VIEW_ALL_DATA");
            adminPrivileges.add("MANAGE_SESSIONS");
            adminPrivileges.add("MANAGE_SCRIPTS");

            Role adminRole = new Role("ADMIN", "Administrator with full system access", adminPrivileges);
            roleRepository.save(adminRole);
            System.out.println("✓ Created default ADMIN role");
        }

        // Create ACTOR role if it doesn't exist
        if (!roleRepository.findByName("ACTOR").isPresent()) {
            Set<String> actorPrivileges = new HashSet<>();
            actorPrivileges.add("VIEW_OWN_PROFILE");
            actorPrivileges.add("UPDATE_OWN_PROFILE");
            actorPrivileges.add("VIEW_ASSIGNED_CHARACTERS");
            actorPrivileges.add("VIEW_REHEARSALS");
            actorPrivileges.add("UPDATE_OWN_AVAILABILITY");

            Role actorRole = new Role("ACTOR", "Actor with access to own profile and assignments", actorPrivileges);
            roleRepository.save(actorRole);
            System.out.println("✓ Created default ACTOR role");
        }

        // Create DIRECTOR role if it doesn't exist
        // Directors are admins, so they get ALL admin privileges plus director-specific ones
        if (!roleRepository.findByName("DIRECTOR").isPresent()) {
            Set<String> directorPrivileges = new HashSet<>();
            
            // All ADMIN privileges (directors are admins)
            directorPrivileges.add("CREATE_USER");
            directorPrivileges.add("DELETE_USER");
            directorPrivileges.add("UPDATE_USER");
            directorPrivileges.add("VIEW_ALL_USERS");
            directorPrivileges.add("MANAGE_ROLES");
            directorPrivileges.add("ASSIGN_ROLES");
            directorPrivileges.add("CREATE_ACTOR");
            directorPrivileges.add("DELETE_ACTOR");
            directorPrivileges.add("UPDATE_ACTOR");
            directorPrivileges.add("VIEW_ALL_ACTORS");
            directorPrivileges.add("CREATE_PLAY");
            directorPrivileges.add("DELETE_PLAY");
            directorPrivileges.add("UPDATE_PLAY");
            directorPrivileges.add("VIEW_ALL_PLAYS");
            directorPrivileges.add("CREATE_CHARACTER");
            directorPrivileges.add("DELETE_CHARACTER");
            directorPrivileges.add("UPDATE_CHARACTER");
            directorPrivileges.add("VIEW_ALL_CHARACTERS");
            directorPrivileges.add("CREATE_REHEARSAL");
            directorPrivileges.add("DELETE_REHEARSAL");
            directorPrivileges.add("UPDATE_REHEARSAL");
            directorPrivileges.add("VIEW_ALL_REHEARSALS");
            directorPrivileges.add("MANAGE_ASSIGNMENTS");
            directorPrivileges.add("VIEW_ALL_DATA");
            directorPrivileges.add("MANAGE_SESSIONS");
            directorPrivileges.add("MANAGE_SCRIPTS");
            
            // Director-specific privileges
            directorPrivileges.add("ASSIGN_CHARACTERS");
            directorPrivileges.add("MANAGE_REHEARSAL_PARTICIPATION");

            Role directorRole = new Role("DIRECTOR", "Director with full admin access plus director-specific privileges", directorPrivileges);
            roleRepository.save(directorRole);
            System.out.println("✓ Created default DIRECTOR role");
        }
    }
}

