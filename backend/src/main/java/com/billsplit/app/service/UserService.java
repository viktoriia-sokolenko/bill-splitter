package com.billsplit.app.service;

import com.billsplit.app.data.User;
import com.billsplit.app.data.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserService {

  private final UserRepository userRepository;

  public UserService(UserRepository userRepository) {
    this.userRepository = userRepository;
  }

  public List<User> getAllUsers() {
    return userRepository.findAll();
  }

  public Optional<User> getUserById(Long userId) {
    return userRepository.findById(userId);
  }

  public Optional<User> getUserByUsername(String username) {
    return userRepository.findByUsername(username);
  }

  public User createOrUpdateUser(String username, String preferences) {

    Optional<User> existingUser = userRepository.findByUsername(username);

    if (existingUser.isPresent()) {
        User user = existingUser.get();
        if (preferences != null) {
          user.setPreferences(preferences);
          return userRepository.save(user);
        } else {
          return user;
        }
    }

    User user = new User(username, preferences);
    return userRepository.save(user);
  }

}
