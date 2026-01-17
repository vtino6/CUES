package com.valentino.rehearsalmanager.service;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Random;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.model.ParticipationStatus;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.Production;
import com.valentino.rehearsalmanager.model.ProductionParticipation;
import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.PlayRepository;
import com.valentino.rehearsalmanager.repository.ProductionParticipationRepository;
import com.valentino.rehearsalmanager.repository.ProductionRepository;
import com.valentino.rehearsalmanager.repository.ScriptRepository;
import com.valentino.rehearsalmanager.repository.UserRepository;

@Service
public class ProductionService {

    private final ProductionRepository productionRepository;
    private final ProductionParticipationRepository participationRepository;
    private final UserRepository userRepository;
    private final PlayRepository playRepository;
    private final ScriptRepository scriptRepository;
    private final Random random = new Random();

    // Characters for code generation (alphanumeric, excluding confusing chars like 0, O, I, 1)
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 6;

    public ProductionService(
            ProductionRepository productionRepository,
            ProductionParticipationRepository participationRepository,
            UserRepository userRepository,
            PlayRepository playRepository,
            ScriptRepository scriptRepository) {
        this.productionRepository = productionRepository;
        this.participationRepository = participationRepository;
        this.userRepository = userRepository;
        this.playRepository = playRepository;
        this.scriptRepository = scriptRepository;
    }

    /**
     * Generate a unique 6-character alphanumeric code
     */
    private String generateUniqueCode() {
        String code;
        int attempts = 0;
        do {
            code = generateRandomCode();
            attempts++;
            if (attempts > 100) {
                throw new RuntimeException("Failed to generate unique production code after 100 attempts");
            }
        } while (productionRepository.existsByCodeIgnoreCase(code));
        
        return code.toUpperCase();
    }

    /**
     * Generate a random 6-character alphanumeric code
     */
    private String generateRandomCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
        }
        return code.toString();
    }

    @Transactional
    public Production createProduction(Long createdById, Integer maxParticipants, Play newPlay, Long existingPlayId, String name) {
        User creator = userRepository.findById(createdById)
                .orElseThrow(() -> new RuntimeException("User not found: " + createdById));

        if (newPlay == null && existingPlayId == null) {
            throw new IllegalArgumentException("Either newPlay or existingPlayId is required when creating a production");
        }

        if (newPlay != null && existingPlayId != null) {
            throw new IllegalArgumentException("Cannot provide both newPlay and existingPlayId");
        }

        // Create production first
        Production production = new Production();
        production.setCode(generateUniqueCode());
        production.setCreatedBy(creator);
        production.setActive(true);
        production.setMaxParticipants(maxParticipants);

        Production savedProduction = productionRepository.save(production);
        
        Play savedPlay;
        if (existingPlayId != null) {
            // Use existing play
            savedPlay = playRepository.findById(existingPlayId)
                    .orElseThrow(() -> new RuntimeException("Play not found with id: " + existingPlayId));
            
            // Check if play is already assigned to a production
            if (savedPlay.getProduction() != null) {
                throw new IllegalArgumentException("Play is already assigned to a production");
            }
            
            // Assign play to production
            savedPlay.setProduction(savedProduction);
            savedPlay = playRepository.save(savedPlay);
        } else {
            // Create new play and link it to the production
            newPlay.setProduction(savedProduction);
            newPlay.setCreatedBy(creator); // Set the creator
            savedPlay = playRepository.save(newPlay);
        }
        
        // Set production name: use provided name, or default to play title
        if (name != null && !name.trim().isEmpty()) {
            savedProduction.setName(name.trim());
        } else {
            savedProduction.setName(savedPlay.getTitle());
        }
        productionRepository.save(savedProduction);
        
        // Automatically create participation with DIRECTOR + ADMIN roles for the creator
        ProductionParticipation creatorParticipation = new ProductionParticipation(savedProduction, creator);
        creatorParticipation.getRoles().add("DIRECTOR");
        creatorParticipation.getRoles().add("ADMIN");
        creatorParticipation.setStatus(ParticipationStatus.ACCEPTED);
        participationRepository.save(creatorParticipation);
        
        return savedProduction;
    }

    public List<Production> findAllActive() {
        return productionRepository.findAllActiveWithRelations();
    }

    public List<Production> findByCreator(Long userId) {
        return productionRepository.findByCreatedById(userId);
    }

    public Optional<Production> findByCode(String code) {
        return productionRepository.findByCodeIgnoreCase(code);
    }

    @Transactional
    public ProductionParticipation joinProduction(String code, Long userId) {
        Production production = productionRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new RuntimeException("Production not found with code: " + code));

        if (!production.isActive()) {
            throw new IllegalStateException("Production is not active");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));

        // Check if user already joined
        if (participationRepository.existsByProductionIdAndUserId(production.getId(), userId)) {
            throw new IllegalStateException("User has already joined this production");
        }

        // Check participant limit
        if (production.getMaxParticipants() != null) {
            long currentParticipants = participationRepository.findByProductionId(production.getId()).size();
            if (currentParticipants >= production.getMaxParticipants()) {
                throw new IllegalStateException("Production has reached maximum participants");
            }
        }

        // Create participation with NO roles (empty set) - user is just a participant
        ProductionParticipation participation = new ProductionParticipation(production, user);
        participation.setRoles(new HashSet<>()); // Empty - no privileges until director assigns roles
        participation.setStatus(ParticipationStatus.ACCEPTED);
        return participationRepository.save(participation);
    }

    @Transactional
    public void deactivateProduction(Long productionId) {
        Production production = productionRepository.findById(productionId)
                .orElseThrow(() -> new RuntimeException("Production not found: " + productionId));
        
        production.setActive(false);
        productionRepository.save(production);
    }

    @Transactional
    public void deleteProduction(Long productionId) {
        productionRepository.deleteById(productionId);
    }

    public List<ProductionParticipation> getProductionParticipations(Long productionId) {
        return participationRepository.findByProductionIdWithUserAndRoles(productionId);
    }

    public List<ProductionParticipation> getUserParticipations(Long userId) {
        return participationRepository.findByUserIdWithProductionAndPlay(userId);
    }

    public Optional<Production> findById(Long productionId) {
        return productionRepository.findById(productionId);
    }

    @Transactional
    public void selectScriptForProduction(Long productionId, Long scriptId) {
        Production production = productionRepository.findById(productionId)
            .orElseThrow(() -> new RuntimeException("Production not found: " + productionId));
        
        if (scriptId == null) {
            production.setSelectedScript(null);
        } else {
            Script script = scriptRepository.findById(scriptId)
                .orElseThrow(() -> new RuntimeException("Script not found: " + scriptId));
            
            // Verify script belongs to one of the production's plays
            if (production.getPlays() != null && script.getPlay() != null) {
                boolean belongsToProduction = production.getPlays().stream()
                    .anyMatch(play -> play.getId().equals(script.getPlay().getId()));
                
                if (!belongsToProduction) {
                    throw new IllegalArgumentException("Script does not belong to any play in this production");
                }
            }
            
            production.setSelectedScript(script);
        }
        
        productionRepository.save(production);
    }
}
