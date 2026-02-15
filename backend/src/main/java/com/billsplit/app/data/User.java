package com.billsplit.app.data;

import jakarta.persistence.*;


@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String preferences;

    public User() {
    }

    public User(String name, String preferences) {
        this.name = name;
        this.preferences = preferences;
    }
}
