package com.valentino.rehearsalmanager.service;

import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.repository.PlayRepository;

@Service
public class PlayService {

    private final PlayRepository playRepository;

    public PlayService(PlayRepository playRepository) {
        this.playRepository = playRepository;
    }

    @Transactional(readOnly = true)
    public List<Play> findAll() {
        // Use optimized query to load production but avoid loading User relationships (which have eager roles)
        // The transaction keeps the session open so lazy-loaded production can be serialized
        return playRepository.findAllOptimized();
    }

    public Optional<Play> findById(Long id) {
        return playRepository.findById(id);
    }

    /**
     * Save a play. Plays can be created independently and later connected to sessions.
     */
    @Transactional
    public Play save(Play play) {
        return playRepository.save(play);
    }

    /**
     * Delete a play by ID.
     * This will cascade delete all related sessions, characters, and rehearsals.
     */
    @Transactional
    public void deleteById(Long id) {
        playRepository.deleteById(id);
    }

    /**
     * Check if a play has a production.
     * Since play belongs to production, we check if the play has a production reference.
     */
    public boolean hasProduction(Long playId) {
        Optional<Play> play = playRepository.findById(playId);
        return play.isPresent() && play.get().getProduction() != null;
    }
}
