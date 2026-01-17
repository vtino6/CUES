package com.valentino.rehearsalmanager.service;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;

import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.ScriptLine;
import com.valentino.rehearsalmanager.repository.CharacterRepository;

@Service
public class ScriptParserService {

    private final CharacterRepository characterRepository;

    // Pattern to match character name at start of line: "CHARACTER:" or "CHARACTER." or "Character:" or "Character."
    // More restrictive: must be short (character names are typically 1-3 words, max 40 chars)
    // Must end with colon or period, and the part before colon/period should look like a name (not dialogue)
    private static final Pattern CHARACTER_PATTERN = Pattern.compile("^([A-Z][A-Za-z\\s'-]{1,40}?)[:.]\\s*(.*)$");
    
    // Pattern to match standalone character name lines (all caps, no punctuation, typically short)
    // Examples: "HAMLET", "Hamlet", "LAERTES", "Ophelia", "KING", "QUEEN"
    // Must be all caps or title case, no lowercase letters in the middle, and not too long
    // Accepts: "HAMLET", "Hamlet", "KING CLAUDIUS", "King Claudius"
    private static final Pattern STANDALONE_CHARACTER_PATTERN = Pattern.compile("^([A-Z][A-Za-z\\s'-]{0,30})$");
    
    // Pattern to match scene/act markers: "ACT 1, SCENE 2" or "Act 1, Scene 2"
    private static final Pattern SCENE_PATTERN = Pattern.compile("(?:ACT|Act)\\s*(\\d+)[,\\s]*(?:SCENE|Scene)\\s*(\\d+)", Pattern.CASE_INSENSITIVE);
    
    // Pattern to match scene markers like "Elsinore. Scene I." or "Scene I." or "SCENE I"
    private static final Pattern SCENE_MARKER_PATTERN = Pattern.compile("^([A-Z][A-Za-z\\s,.'-]*?)\\.?\\s*(?:Scene|SCENE)\\s+([IVX]+|\\d+)\\.?\\s*([A-Za-z\\s,.'-]*?)\\.?$", Pattern.CASE_INSENSITIVE);
    
    // Pattern to match standalone scene markers: "Scene I" or "SCENE 1" or "Scene I. Elsinore. A platform before the Castle. SCENE"
    private static final Pattern SIMPLE_SCENE_PATTERN = Pattern.compile("^(?:Scene|SCENE)\\s+([IVX]+|\\d+)\\.?\\s*([A-Za-z\\s,.'-]*?)\\.?\\s*(?:SCENE)?$", Pattern.CASE_INSENSITIVE);

    public ScriptParserService(CharacterRepository characterRepository) {
        this.characterRepository = characterRepository;
    }

    /**
     * Parse a script file and create ScriptLine entities
     * Supports both .txt and .pdf files
     */
    public List<ScriptLine> parseScript(InputStream fileInputStream, Script script, Play play, String fileExtension) throws IOException {
        // For PDF files, extract text first
        if ("pdf".equalsIgnoreCase(fileExtension)) {
            String pdfText = extractTextFromPDF(fileInputStream);
            // Convert PDF text to InputStream for parsing
            fileInputStream = new ByteArrayInputStream(pdfText.getBytes(StandardCharsets.UTF_8));
        }
        
        return parseTextScript(fileInputStream, script, play);
    }

    /**
     * Extract text from PDF file
     */
    private String extractTextFromPDF(InputStream pdfInputStream) throws IOException {
        byte[] pdfBytes = pdfInputStream.readAllBytes();
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setStartPage(1);
            stripper.setEndPage(document.getNumberOfPages());
            return stripper.getText(document);
        }
    }

    /**
     * Parse a text script file and create ScriptLine entities
     */
    private List<ScriptLine> parseTextScript(InputStream fileInputStream, Script script, Play play) throws IOException {
        List<ScriptLine> lines = new ArrayList<>();
        List<Character> playCharacters = characterRepository.findByPlayId(play.getId());
        
        String currentAct = null;
        String currentScene = null;
        int sequenceOrder = 0;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(fileInputStream, StandardCharsets.UTF_8))) {
            
            String line;
            String currentCharacterName = null;
            StringBuilder currentLineText = new StringBuilder();

            while ((line = reader.readLine()) != null) {
                line = line.trim();
                
                if (line.isEmpty()) {
                    continue;
                }

                // Check for scene/act markers: "ACT 1, SCENE 2"
                Matcher sceneMatcher = SCENE_PATTERN.matcher(line);
                if (sceneMatcher.find()) {
                    currentAct = sceneMatcher.group(1);
                    currentScene = sceneMatcher.group(2);
                    String sceneText = line; // Use full line as scene text
                    String normalizedSceneKey = normalizeSceneKey(sceneText, currentAct, currentScene);
                    // Create a stage direction line for scene markers
                    ScriptLine sceneLine = new ScriptLine();
                    sceneLine.setScript(script);
                    sceneLine.setLineText(sceneText);
                    sceneLine.setSequenceOrder(sequenceOrder++);
                    sceneLine.setAct(currentAct);
                    sceneLine.setSceneNumber(currentScene);
                    sceneLine.setScene(normalizedSceneKey); // Store normalized scene key (e.g., "Act 1, Scene 2")
                    sceneLine.setCharacter(null);
                    lines.add(sceneLine);
                    continue;
                }

                // Check for scene markers like "Elsinore. Scene I. Elsinore. A platform before the Castle."
                Matcher sceneMarkerMatcher = SCENE_MARKER_PATTERN.matcher(line);
                if (sceneMarkerMatcher.matches()) {
                    String sceneNum = sceneMarkerMatcher.group(2).trim();
                    String sceneText = line; // Use full line as scene text
                    String normalizedSceneKey = normalizeSceneKey(sceneText, currentAct, sceneNum);
                    
                    // Create a stage direction line for scene markers
                    ScriptLine sceneLine = new ScriptLine();
                    sceneLine.setScript(script);
                    sceneLine.setLineText(sceneText);
                    sceneLine.setSequenceOrder(sequenceOrder++);
                    sceneLine.setSceneNumber(sceneNum);
                    sceneLine.setScene(normalizedSceneKey); // Store normalized scene key (e.g., "Scene I")
                    sceneLine.setCharacter(null);
                    lines.add(sceneLine);
                    continue;
                }

                // Check for simple scene markers: "Scene I" or "SCENE 1"
                Matcher simpleSceneMatcher = SIMPLE_SCENE_PATTERN.matcher(line);
                if (simpleSceneMatcher.matches()) {
                    String sceneNum = simpleSceneMatcher.group(1).trim();
                    String sceneText = line; // Use full line as scene text
                    String normalizedSceneKey = normalizeSceneKey(sceneText, currentAct, sceneNum);
                    
                    // Create a stage direction line for scene markers
                    ScriptLine sceneLine = new ScriptLine();
                    sceneLine.setScript(script);
                    sceneLine.setLineText(sceneText);
                    sceneLine.setSequenceOrder(sequenceOrder++);
                    sceneLine.setSceneNumber(sceneNum);
                    sceneLine.setScene(normalizedSceneKey); // Store normalized scene key (e.g., "Scene I")
                    sceneLine.setCharacter(null);
                    lines.add(sceneLine);
                    continue;
                }

                // Check if line is a standalone character name (any case, no punctuation, on its own line)
                // This handles formats like:
                // BERNARDO
                // Who's there?
                // 
                // HAMLET, Hamlet, hamlet (all will be normalized when matching to database)
                Matcher standaloneCharMatcher = STANDALONE_CHARACTER_PATTERN.matcher(line);
                boolean isStandaloneCharacter = standaloneCharMatcher.matches() && 
                    line.length() < 40 && // Character names are typically short
                    !line.contains(".") && !line.contains(",") && !line.contains("!") && !line.contains("?") && // No punctuation
                    line.split("\\s+").length <= 3 && // Character names are typically 1-3 words
                    // Accept any case: all caps, title case, or all lowercase (normalization happens during matching)
                    (line.equals(line.toUpperCase()) || // All caps: "BERNARDO", "HAMLET"
                     (line.length() > 0 && java.lang.Character.isUpperCase(line.charAt(0)) && line.substring(1).equals(line.substring(1).toLowerCase())) || // Title case: "Hamlet", "Bernardo"
                     line.equals(line.toLowerCase())); // All lowercase: "hamlet" (will be normalized when matching)
                
                if (isStandaloneCharacter) {
                    // Save previous line if exists
                    if (currentCharacterName != null && currentLineText.length() > 0) {
                        Character character = matchCharacterToDatabase(currentCharacterName, playCharacters);
                        ScriptLine scriptLine = createScriptLine(
                            script, currentLineText.toString().trim(), 
                            sequenceOrder++, character, currentCharacterName,
                            currentAct, currentScene
                        );
                        lines.add(scriptLine);
                        currentLineText.setLength(0);
                    }
                    
                    // Start new character line (dialogue will come on next non-empty line)
                    currentCharacterName = line.trim();
                    // Don't append anything yet - wait for the next line which will be the dialogue
                    continue;
                }
                
                // Check if line starts with a character name followed by colon/period
                // But only if the name part looks like a character name (short, no lowercase in middle)
                Matcher charMatcher = CHARACTER_PATTERN.matcher(line);
                if (charMatcher.matches()) {
                    String potentialName = charMatcher.group(1).trim();
                    // Additional validation: character names shouldn't be too long or contain lowercase in the middle
                    // (unless it's a proper name like "King Claudius")
                    boolean looksLikeCharacterName = potentialName.length() <= 40 && 
                        (potentialName.equals(potentialName.toUpperCase()) || // All caps
                         potentialName.matches("^[A-Z][a-z]+(\\s+[A-Z][a-z]+)*$")); // Proper case like "King Claudius"
                    
                    if (looksLikeCharacterName) {
                        // Save previous line if exists
                        if (currentCharacterName != null && currentLineText.length() > 0) {
                            Character character = matchCharacterToDatabase(currentCharacterName, playCharacters);
                            ScriptLine scriptLine = createScriptLine(
                                script, currentLineText.toString().trim(), 
                                sequenceOrder++, character, currentCharacterName,
                                currentAct, currentScene
                            );
                            lines.add(scriptLine);
                            currentLineText.setLength(0);
                        }
                        
                        // Start new character line
                        currentCharacterName = potentialName;
                        String dialogue = charMatcher.group(2).trim();
                        if (!dialogue.isEmpty()) {
                            currentLineText.append(dialogue);
                        }
                        continue;
                    }
                }
                
                // Continuation of dialogue or stage direction
                if (currentCharacterName != null) {
                    // Continuation of character dialogue
                    if (currentLineText.length() > 0) {
                        currentLineText.append(" ");
                    }
                    currentLineText.append(line);
                } else {
                    // Stage direction or other text
                    ScriptLine stageLine = new ScriptLine();
                    stageLine.setScript(script);
                    stageLine.setLineText(line);
                    stageLine.setSequenceOrder(sequenceOrder++);
                    stageLine.setAct(currentAct);
                    stageLine.setSceneNumber(currentScene);
                    // Use normalized scene key
                    stageLine.setScene(normalizeSceneKey(null, currentAct, currentScene));
                    stageLine.setCharacter(null);
                    lines.add(stageLine);
                }
            }

            // Save last line if exists
            if (currentCharacterName != null && currentLineText.length() > 0) {
                Character character = matchCharacterToDatabase(currentCharacterName, playCharacters);
                ScriptLine scriptLine = createScriptLine(
                    script, currentLineText.toString().trim(),
                    sequenceOrder++, character, currentCharacterName,
                    currentAct, currentScene
                );
                lines.add(scriptLine);
            }
        }

        return lines;
    }

    /**
     * Match character name from script to database character
     * Made public so it can be used by ScriptService for re-matching
     * Handles case-insensitive matching (e.g., "HAMLET" matches "Hamlet", "hamlet", "HAMLET")
     */
    public Character matchCharacterToDatabase(String scriptCharacterName, List<Character> playCharacters) {
        if (playCharacters == null || playCharacters.isEmpty() || scriptCharacterName == null || scriptCharacterName.trim().isEmpty()) {
            return null;
        }

        // Normalize script character name (uppercase, remove extra spaces, remove apostrophes)
        String normalizedScriptName = normalizeCharacterName(scriptCharacterName.trim());

        // Try exact match first (case-insensitive, normalized)
        for (Character character : playCharacters) {
            if (character.getName() == null) continue;
            String normalizedDbName = normalizeCharacterName(character.getName().trim());
            if (normalizedDbName.equals(normalizedScriptName)) {
                System.out.println("  Exact match: \"" + scriptCharacterName + "\" -> \"" + character.getName() + "\"");
                return character;
            }
        }

        // Try partial match (e.g., "KING CLAUDIUS" matches "Claudius", "KING" matches "king")
        // Check if one contains the other (normalized)
        for (Character character : playCharacters) {
            if (character.getName() == null) continue;
            String normalizedDbName = normalizeCharacterName(character.getName().trim());
            
            // Check if script name contains DB name or vice versa
            if (normalizedScriptName.contains(normalizedDbName) || normalizedDbName.contains(normalizedScriptName)) {
                // But avoid matching single letters or very short words
                if (normalizedDbName.length() >= 3 && normalizedScriptName.length() >= 3) {
                    System.out.println("  Partial match: \"" + scriptCharacterName + "\" -> \"" + character.getName() + "\"");
                    return character;
                }
            }
        }

        // Try word-by-word match (e.g., "KING CLAUDIUS" matches "King" if DB has "king")
        String[] scriptWords = normalizedScriptName.split("\\s+");
        for (Character character : playCharacters) {
            if (character.getName() == null) continue;
            String normalizedDbName = normalizeCharacterName(character.getName().trim());
            String[] dbWords = normalizedDbName.split("\\s+");
            
            // Check if any word from script matches any word from DB name
            for (String scriptWord : scriptWords) {
                for (String dbWord : dbWords) {
                    if (scriptWord.length() >= 3 && dbWord.length() >= 3 && scriptWord.equals(dbWord)) {
                        System.out.println("  Word match: \"" + scriptCharacterName + "\" (word: \"" + scriptWord + "\") -> \"" + character.getName() + "\"");
                        return character;
                    }
                }
            }
        }

        // Try fuzzy match using Levenshtein distance (simple version)
        Character bestMatch = null;
        int bestScore = Integer.MAX_VALUE;

        for (Character character : playCharacters) {
            if (character.getName() == null) continue;
            String normalizedDbName = normalizeCharacterName(character.getName().trim());
            int distance = levenshteinDistance(normalizedScriptName, normalizedDbName);
            int maxLength = Math.max(normalizedScriptName.length(), normalizedDbName.length());
            if (maxLength == 0) continue;
            
            int similarity = (maxLength - distance) * 100 / maxLength;
            
            // If similarity is above 70%, consider it a match
            if (similarity > 70 && distance < bestScore) {
                bestScore = distance;
                bestMatch = character;
            }
        }
        
        if (bestMatch != null) {
            System.out.println("  Fuzzy match: \"" + scriptCharacterName + "\" -> \"" + bestMatch.getName() + "\"");
        } else {
            System.out.println("  No match found for: \"" + scriptCharacterName + "\"");
        }

        return bestMatch;
    }

    /**
     * Normalize character name for comparison
     * Converts to uppercase, removes apostrophes, normalizes whitespace
     * This ensures "HAMLET", "Hamlet", "hamlet" all match
     */
    private String normalizeCharacterName(String name) {
        if (name == null || name.trim().isEmpty()) return "";
        return name.toUpperCase()
                .replaceAll("'", "")  // Remove apostrophes
                .replaceAll("-", " ")  // Replace hyphens with spaces
                .replaceAll("\\s+", " ")  // Normalize whitespace
                .trim();
    }

    /**
     * Simple Levenshtein distance calculation
     */
    private int levenshteinDistance(String s1, String s2) {
        int[][] dp = new int[s1.length() + 1][s2.length() + 1];

        for (int i = 0; i <= s1.length(); i++) {
            for (int j = 0; j <= s2.length(); j++) {
                if (i == 0) {
                    dp[i][j] = j;
                } else if (j == 0) {
                    dp[i][j] = i;
                } else {
                    dp[i][j] = Math.min(
                        Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1),
                        dp[i - 1][j - 1] + (s1.charAt(i - 1) == s2.charAt(j - 1) ? 0 : 1)
                    );
                }
            }
        }

        return dp[s1.length()][s2.length()];
    }

    /**
     * Normalize scene text to a consistent scene key
     * Extracts just the scene identifier (e.g., "Scene I", "Scene IX", "Scene 1")
     * Pattern: "Scene IX. A room in the Castle." -> "Scene IX"
     * Pattern: "Act 1, Scene 2" -> "Act 1, Scene 2"
     * This makes scene matching more reliable regardless of the full descriptive text
     * Made public so it can be used by ScriptService for normalizing existing scene keys
     */
    public String normalizeSceneKey(String sceneText, String act, String sceneNumber) {
        if (sceneText == null || sceneText.trim().isEmpty()) {
            // Fallback: construct from act and scene number
            if (act != null && sceneNumber != null) {
                return "Act " + act + ", Scene " + sceneNumber;
            } else if (sceneNumber != null) {
                return "Scene " + sceneNumber;
            }
            return sceneText;
        }
        
        // First, try to extract everything before the first period
        // Pattern: "Scene IX. A room in the Castle." -> "Scene IX"
        int firstPeriodIndex = sceneText.indexOf('.');
        if (firstPeriodIndex > 0) {
            String beforePeriod = sceneText.substring(0, firstPeriodIndex).trim();
            // Check if it matches a scene pattern
            Matcher simpleSceneMatcher = SIMPLE_SCENE_PATTERN.matcher(beforePeriod);
            if (simpleSceneMatcher.matches()) {
                String sceneNum = simpleSceneMatcher.group(1).trim();
                return "Scene " + sceneNum;
            }
            // Also check if it's just "Scene [ROMAN_NUMERAL]" or "Scene [NUMBER]"
            Pattern sceneBeforePeriodPattern = Pattern.compile("^(?:Scene|SCENE)\\s+([IVX]+|\\d+)$", Pattern.CASE_INSENSITIVE);
            Matcher beforePeriodMatcher = sceneBeforePeriodPattern.matcher(beforePeriod);
            if (beforePeriodMatcher.matches()) {
                String sceneNum = beforePeriodMatcher.group(1).trim();
                return "Scene " + sceneNum;
            }
        }
        
        // Try to extract "Scene I" or "Scene 1" pattern from the full text
        Matcher simpleSceneMatcher = SIMPLE_SCENE_PATTERN.matcher(sceneText);
        if (simpleSceneMatcher.matches()) {
            String sceneNum = simpleSceneMatcher.group(1).trim();
            return "Scene " + sceneNum;
        }
        
        // Try ACT/SCENE pattern
        Matcher sceneMatcher = SCENE_PATTERN.matcher(sceneText);
        if (sceneMatcher.find()) {
            String actNum = sceneMatcher.group(1);
            String sceneNum = sceneMatcher.group(2);
            return "Act " + actNum + ", Scene " + sceneNum;
        }
        
        // Try scene marker pattern
        Matcher sceneMarkerMatcher = SCENE_MARKER_PATTERN.matcher(sceneText);
        if (sceneMarkerMatcher.matches()) {
            String sceneNum = sceneMarkerMatcher.group(2).trim();
            return "Scene " + sceneNum;
        }
        
        // Fallback: if we have sceneNumber, use it
        if (sceneNumber != null && !sceneNumber.trim().isEmpty()) {
            if (act != null && !act.trim().isEmpty()) {
                return "Act " + act + ", Scene " + sceneNumber;
            }
            return "Scene " + sceneNumber;
        }
        
        // Last resort: return original text (shouldn't happen if parsing worked)
        return sceneText;
    }

    /**
     * Create a ScriptLine entity
     */
    private ScriptLine createScriptLine(Script script, String lineText, Integer sequenceOrder,
                                      Character character, String scriptCharacterName,
                                      String act, String sceneNumber) {
        ScriptLine scriptLine = new ScriptLine();
        scriptLine.setScript(script);
        scriptLine.setLineText(lineText);
        scriptLine.setSequenceOrder(sequenceOrder);
        scriptLine.setCharacter(character);
        scriptLine.setScriptCharacterName(scriptCharacterName);
        scriptLine.setAct(act);
        scriptLine.setSceneNumber(sceneNumber);
        // Use normalized scene key (e.g., "Scene I" or "Act 1, Scene 2")
        scriptLine.setScene(normalizeSceneKey(null, act, sceneNumber));
        return scriptLine;
    }
}

