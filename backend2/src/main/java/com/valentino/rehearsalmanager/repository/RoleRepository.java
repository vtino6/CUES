package com.valentino.rehearsalmanager.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import com.valentino.rehearsalmanager.model.Role;

public interface RoleRepository extends JpaRepository<Role, Long> {

    Optional<Role> findByName(String name);
    boolean existsByName(String name);
}





