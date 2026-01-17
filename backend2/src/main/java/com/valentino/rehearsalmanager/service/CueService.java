package com.valentino.rehearsalmanager.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.model.Cue;
import com.valentino.rehearsalmanager.model.CueReadReceipt;
import com.valentino.rehearsalmanager.model.Production;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.CueReadReceiptRepository;
import com.valentino.rehearsalmanager.repository.CueRepository;
import com.valentino.rehearsalmanager.repository.ProductionRepository;
import com.valentino.rehearsalmanager.repository.UserRepository;

@Service
public class CueService {

    private final CueRepository cueRepository;
    private final CueReadReceiptRepository readReceiptRepository;
    private final ProductionRepository productionRepository;
    private final UserRepository userRepository;

    public CueService(
            CueRepository cueRepository,
            CueReadReceiptRepository readReceiptRepository,
            ProductionRepository productionRepository,
            UserRepository userRepository) {
        this.cueRepository = cueRepository;
        this.readReceiptRepository = readReceiptRepository;
        this.productionRepository = productionRepository;
        this.userRepository = userRepository;
    }

    /**
     * Create a cue (message) for a specific user
     */
    @Transactional
    public Cue createCueForUser(Long productionId, Long createdById, Long targetUserId, String message) {
        Production production = productionRepository.findById(productionId)
                .orElseThrow(() -> new RuntimeException("Production not found"));
        User createdBy = userRepository.findById(createdById)
                .orElseThrow(() -> new RuntimeException("User not found"));
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("Target user not found"));

        Cue cue = new Cue();
        cue.setProduction(production);
        cue.setCreatedBy(createdBy);
        cue.setTargetUser(targetUser);
        cue.setTargetAllActors(false);
        cue.setMessage(message);
        // readReceipts is initialized as empty list in Cue constructor
        // New cues are unread by default (no read receipts)

        return cueRepository.save(cue);
    }

    /**
     * Create a cue (message) for all actors in a production
     */
    @Transactional
    public Cue createCueForAllActors(Long productionId, Long createdById, String message) {
        Production production = productionRepository.findById(productionId)
                .orElseThrow(() -> new RuntimeException("Production not found"));
        User createdBy = userRepository.findById(createdById)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cue cue = new Cue();
        cue.setProduction(production);
        cue.setCreatedBy(createdBy);
        cue.setTargetUser(null);
        cue.setTargetAllActors(true);
        cue.setMessage(message);
        // readReceipts is initialized as empty list in Cue constructor
        // New cues are unread by default (no read receipts)

        return cueRepository.save(cue);
    }

    /**
     * Get all cues for a user (their own + broadcast cues for productions they're in)
     */
    public List<Cue> getCuesForUser(Long userId) {
        List<Cue> cues = cueRepository.findForUser(userId);
        // Initialize production.plays to avoid lazy loading issues
        for (Cue cue : cues) {
            if (cue.getProduction() != null && cue.getProduction().getPlays() != null) {
                cue.getProduction().getPlays().size(); // Force initialization
            }
        }
        return cues;
    }

    /**
     * Get cues for a specific production and user
     */
    public List<Cue> getCuesForProductionAndUser(Long productionId, Long userId) {
        List<Cue> cues = cueRepository.findByProductionIdAndUser(productionId, userId);
        // Initialize production.plays to avoid lazy loading issues
        for (Cue cue : cues) {
            if (cue.getProduction() != null && cue.getProduction().getPlays() != null) {
                cue.getProduction().getPlays().size(); // Force initialization
            }
        }
        return cues;
    }

    /**
     * Get all cues for a production (for director view)
     */
    public List<Cue> getCuesForProduction(Long productionId) {
        List<Cue> cues = cueRepository.findByProductionIdOrderByCreatedAtDesc(productionId);
        // Initialize production.plays to avoid lazy loading issues
        for (Cue cue : cues) {
            if (cue.getProduction() != null && cue.getProduction().getPlays() != null) {
                cue.getProduction().getPlays().size(); // Force initialization
            }
        }
        return cues;
    }

    /**
     * Mark a cue as read by a user
     */
    @Transactional
    public CueReadReceipt markCueAsRead(Long cueId, Long userId) {
        Cue cue = cueRepository.findById(cueId)
                .orElseThrow(() -> new RuntimeException("Cue not found"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if already read
        Optional<CueReadReceipt> existing = readReceiptRepository.findByCueIdAndUserId(cueId, userId);
        if (existing.isPresent()) {
            return existing.get();
        }

        CueReadReceipt receipt = new CueReadReceipt(cue, user);
        return readReceiptRepository.save(receipt);
    }

    /**
     * Check if user has read a cue
     */
    public boolean hasUserReadCue(Long cueId, Long userId) {
        return readReceiptRepository.existsByCueIdAndUserId(cueId, userId);
    }

    /**
     * Get count of unread cues for a user
     */
    public long getUnreadCountForUser(Long userId) {
        return cueRepository.countUnreadForUser(userId);
    }

    /**
     * Get count of unread cues for a user in a specific production
     */
    public long getUnreadCountForUserAndProduction(Long userId, Long productionId) {
        return cueRepository.countUnreadForUserAndProduction(userId, productionId);
    }

    /**
     * Get a cue by ID
     */
    public Optional<Cue> getCueById(Long cueId) {
        return cueRepository.findById(cueId);
    }

    /**
     * Delete a cue (for cleanup if needed)
     */
    @Transactional
    public void deleteCue(Long cueId) {
        cueRepository.deleteById(cueId);
    }
}

