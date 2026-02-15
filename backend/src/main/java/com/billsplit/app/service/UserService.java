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

  public User createUser(String name, String preferences) {
    User user = new User(name, preferences);
    return userRepository.save(user);
  }

}
