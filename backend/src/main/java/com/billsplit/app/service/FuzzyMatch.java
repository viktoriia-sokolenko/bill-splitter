package com.billsplit.app.service;

public class FuzzyMatch {

    public static int score(String target, String query) {
        target = target.toLowerCase();
        query = query.toLowerCase();
        // also check each word individually
        int best = levenshtein(target, query);
        String[] words = target.split("\\s+");
        for (String word : words) {
            best = Math.min(best, levenshtein(word, query));
            // sliding window: check all substrings of word with length == query
            if (word.length() >= query.length()) {
                for (int i = 0; i <= word.length() - query.length(); i++) {
                    best = Math.min(best, levenshtein(word.substring(i, i + query.length()), query));
                }
            }
        }
        return best;
    }

    public static int levenshtein(String a, String b) {
        int[] prev = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) prev[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            int[] curr = new int[b.length() + 1];
            curr[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            prev = curr;
        }
        return prev[b.length()];
    }
}
