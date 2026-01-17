package com.valentino.rehearsalmanager.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.valentino.rehearsalmanager.model.User;

public interface UserRepository extends JpaRepository<User, Long> {

    @EntityGraph(attributePaths = {"roles"})
    @Query("SELECT DISTINCT u FROM User u " +
           "LEFT JOIN FETCH u.roles " +
           "WHERE u.username = :username")
    Optional<User> findByUsername(String username);
    
    Optional<User> findByEmail(String email);
    Optional<User> findByName(String name);
    Optional<User> findByNameAndLast(String name, String last);
}

