package com.billsplit.app.data;

import java.util.List;

import org.springframework.data.annotation.CreatedDate;

import java.time.Instant;
import java.util.ArrayList;

import jakarta.persistence.*;

@Entity
@Table(name = "bills")

public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Double total;
    private Double tip;
    private Double tax;
    private String status;
    private String receiptUrl;

    @CreatedDate
    @Column(name = "CREATED_AT")
    private Instant createdAt;

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL)
    private List<Item> items = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "group_id")
    private Group group;
}