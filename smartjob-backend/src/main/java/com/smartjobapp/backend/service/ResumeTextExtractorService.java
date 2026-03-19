package com.smartjobapp.backend.service;

import lombok.extern.slf4j.Slf4j;
import org.apache.tika.Tika;
import org.apache.tika.exception.TikaException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

@Service
@Slf4j
public class ResumeTextExtractorService {

    private static final int MAX_EXTRACT_CHARS = 50_000;

    private final Tika tika = new Tika();

    public String extractText(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Resume file is required.");
        }

        String originalName = file.getOriginalFilename();
        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException("Invalid file name.");
        }

        String contentType = file.getContentType();
        if (!isSupportedType(contentType, originalName)) {
            throw new IllegalArgumentException("Only PDF, DOC, and DOCX files are supported.");
        }

        try (InputStream inputStream = file.getInputStream()) {
            String extracted = tika.parseToString(inputStream);
            if (extracted == null || extracted.isBlank()) {
                throw new IllegalArgumentException("Could not extract readable text from resume.");
            }

            String normalized = extracted.replaceAll("\\s+", " ").trim();
            if (normalized.length() > MAX_EXTRACT_CHARS) {
                return normalized.substring(0, MAX_EXTRACT_CHARS);
            }
            return normalized;
        } catch (IOException | TikaException ex) {
            log.error("Failed to extract resume text", ex);
            throw new IllegalStateException("Failed to process resume file.");
        }
    }

    private boolean isSupportedType(String contentType, String fileName) {
        String lowerFileName = fileName.toLowerCase();

        boolean validMime = MediaType.APPLICATION_PDF_VALUE.equalsIgnoreCase(contentType)
                || "application/msword".equalsIgnoreCase(contentType)
                || "application/vnd.openxmlformats-officedocument.wordprocessingml.document".equalsIgnoreCase(contentType)
                || "application/octet-stream".equalsIgnoreCase(contentType);

        boolean validExtension = lowerFileName.endsWith(".pdf")
                || lowerFileName.endsWith(".doc")
                || lowerFileName.endsWith(".docx");

        return validMime || validExtension;
    }
}
