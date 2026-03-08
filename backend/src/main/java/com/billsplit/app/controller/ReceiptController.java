package com.billsplit.app.controller;

import com.billsplit.app.data.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/receipts")
@CrossOrigin(origins = "http://localhost:3000")
public class ReceiptController {

    private static final String QUEUE_KEY = "bill_processing_event_queue";

    @Value("${receipt.upload.dir:./receipts}")
    private String uploadDir;

    private final BillRepository billRepository;
    private final GroupRepository groupRepository;
    private final JobRepository jobRepository;
    private final StringRedisTemplate redis;

    public ReceiptController(BillRepository billRepository, GroupRepository groupRepository,
                             JobRepository jobRepository, StringRedisTemplate redis) {
        this.billRepository = billRepository;
        this.groupRepository = groupRepository;
        this.jobRepository = jobRepository;
        this.redis = redis;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadReceipt(
            @RequestParam("file") MultipartFile file,
            @RequestParam("groupId") Long groupId) throws IOException {

        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        // Save file to disk
        Path dir = Paths.get(uploadDir).toAbsolutePath();
        Files.createDirectories(dir);
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Path filePath = dir.resolve(filename);
        Files.copy(file.getInputStream(), filePath);

        // Create bill
        Bill bill = new Bill();
        bill.setGroup(group);
        bill.setStatus("PENDING");
        bill.setReceiptUrl(filePath.toString());
        bill = billRepository.save(bill);

        // Create job
        Job job = new Job();
        job.setBill(bill);
        job.setStatus("PENDING");
        job = jobRepository.save(job);

        // Queue for processing
        redis.opsForList().rightPush(QUEUE_KEY, bill.getId().toString());

        return ResponseEntity.ok(Map.of(
                "billId", bill.getId(),
                "jobId", job.getId(),
                "status", "PENDING"
        ));
    }
}
