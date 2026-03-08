package com.billsplit.app.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

@Service
public class OcrService {

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.model:gemini-2.0-flash}")
    private String model;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public static class ParsedItem {
        public String name;
        public double price;
        public int quantity;

        public ParsedItem(String name, double price, int quantity) {
            this.name = name;
            this.price = price;
            this.quantity = quantity;
        }
    }

    public static class ParsedReceipt {
        public List<ParsedItem> items;
        public double subtotal;
        public double tax;
        public double tip;
        public double total;

        public ParsedReceipt() {
            this.items = new ArrayList<>();
        }
    }

    public ParsedReceipt parseReceipt(Path imagePath) throws IOException {
        byte[] imageBytes = Files.readAllBytes(imagePath);
        String base64Image = Base64.getEncoder().encodeToString(imageBytes);
        String mimeType = Files.probeContentType(imagePath);
        if (mimeType == null) mimeType = "image/jpeg";

        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model
                + ":generateContent?key=" + apiKey;

        String prompt = """
                Parse this receipt image. Return ONLY valid JSON with this exact structure, no markdown:
                {
                  "items": [
                    {"name": "Item Name", "price": 12.99, "quantity": 1}
                  ],
                  "subtotal": 0.0,
                  "tax": 0.0,
                  "tip": 0.0,
                  "total": 0.0
                }
                Rules:
                - Extract every line item with its price and quantity
                - If quantity is not specified, assume 1
                - If subtotal/tax/tip/total are not on the receipt, set them to 0.0
                - Return ONLY the JSON object, no other text
                """;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(Map.of(
                        "parts", List.of(
                                Map.of("text", prompt),
                                Map.of("inline_data", Map.of(
                                        "mime_type", mimeType,
                                        "data", base64Image
                                ))
                        )
                ))
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        ResponseEntity<String> response = restTemplate.exchange(
                url, HttpMethod.POST, new HttpEntity<>(objectMapper.writeValueAsString(requestBody), headers),
                String.class);

        return parseResponse(response.getBody());
    }

    private ParsedReceipt parseResponse(String responseBody) throws IOException {
        JsonNode root = objectMapper.readTree(responseBody);
        JsonNode textNode = root.path("candidates").get(0)
                .path("content").path("parts").get(0).path("text");

        String text = textNode.asText().trim();
        // Strip markdown code fences if present
        if (text.startsWith("```")) {
            text = text.replaceAll("^```[a-zA-Z]*\\n?", "").replaceAll("```$", "").trim();
        }

        JsonNode parsed = objectMapper.readTree(text);

        ParsedReceipt receipt = new ParsedReceipt();
        receipt.subtotal = parsed.path("subtotal").asDouble(0.0);
        receipt.tax = parsed.path("tax").asDouble(0.0);
        receipt.tip = parsed.path("tip").asDouble(0.0);
        receipt.total = parsed.path("total").asDouble(0.0);

        JsonNode items = parsed.path("items");
        if (items.isArray()) {
            for (JsonNode item : items) {
                receipt.items.add(new ParsedItem(
                        item.path("name").asText("Unknown"),
                        item.path("price").asDouble(0.0),
                        item.path("quantity").asInt(1)
                ));
            }
        }

        return receipt;
    }
}
