package com.medibook.repository;

import com.medibook.entity.Role;
import com.medibook.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailAndRole(String email, Role role);
    List<User> findByRoleOrderByIdDesc(Role role);
    long countByRole(Role role);
    Optional<User> findFirstByRole(Role role);
}
