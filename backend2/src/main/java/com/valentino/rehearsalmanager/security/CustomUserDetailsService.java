package com.valentino.rehearsalmanager.security;

import java.util.Collection;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.UserRepository;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        // Force initialization of privileges within the transaction
        if (user.getRoles() != null) {
            user.getRoles().forEach(role -> {
                if (role.getPrivileges() != null) {
                    role.getPrivileges().size(); // Force initialization
                }
            });
        }

        return org.springframework.security.core.userdetails.User.builder()
            .username(user.getUsername())
            .password(user.getPasswordHash())
            .authorities(getAuthorities(user))
            .build();
    }

    private Collection<? extends GrantedAuthority> getAuthorities(User user) {
        Set<String> privileges = user.getAllPrivileges();
        
        // Create authorities from privileges
        return privileges.stream()
            .map(privilege -> new SimpleGrantedAuthority("PRIVILEGE_" + privilege))
            .collect(Collectors.toList());
    }
}

