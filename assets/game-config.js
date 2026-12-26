(function () {
  'use strict';
  // Cipher Quest central puzzle catalogue. Add future puzzles here.
  const DEFAULT_MAX_POINTS = 40;
  const PUZZLES = [
    ["rats", "A Plague of Rats", "01 a plague of rats.html", "Work through the puzzle clues and submit your answers to solve the challenge.", "codes", 40],
    ["bingo", "International Bingo", "02 international bingo.html", "Translate numbers from multiple languages into English across 25 letter spaces and extract the clue.", "codes", 40],
    ["german_compound", "German Compound", "03 german compound.html", "Combine pairs of German words to form animal names, then extract the clue from the table.", "languages", 40],
    ["borrowed", "Borrowed", "04 borrowed.html", "Find the language each English word was borrowed from and extract the clue letters.", "languages", 40],
    ["sorted", "Sorted", "05 sorted.html", "Match each sentence beginning to the language it is written in, then extract the clue.", "languages", 40],
    ["classroom_cultures", "Classroom Cultures", "06 classroom cultures.html", "Match festival foods to the festivals they belong to, then extract the clue letters.", "culture", 40],
    ["confusing_countries", "Confusing Countries", "07 confusing countries.html", "Match country names written in their native scripts to their English names, then extract the clue.", "codes", 40],
    ["cross_through_your_plans", "Cross Through Your Plans", "08 cross through your plans.html", "Complete the crossword with local festival names and read the highlighted yellow letters to extract the clue.", "culture", 40],
    ["culture_hopping", "Culture Hopping", "09 culture hopping.html", "Match each festival date and event to its country of origin and read the numbered slots to extract the clue.", "culture", 40],
    ["multicultural_melodies", "Multicultural Melodies", "10 multicultural melodies.html", "Match each song title to its language and read the numbered slots in order to extract the clue.", "culture", 40],
    ["eurecycling", "Eurecycling", "11 eurecycling.html", "Identify the language and English translation of each labelled object and read the numbered slots to extract the clue.", "languages", 40],
    ["eurosport", "Eurosport", "12 eurosport.html", "Identify the language and English translation of each sport and read the numbered slots to extract the clue.", "languages", 40],
    ["film_fiesta", "Film Fiesta", "13 film fiesta.html", "Arrange the films on the festival board by language and extract the clue from the board.", "culture", 40],
    ["frantic_phonetic_fanatic", "A Frantic Phonetic Fanatic", "14 a frantic phonetic fanatic.html", "Decode the hidden message in the undercover agent’s phonetic letter and submit your answers.", "codes", 40],
    ["where_in_the_world", "Where in the World?", "15 where in the world.html", "Match place name descriptions to city and town names and extract the clue from the highlighted letters.", "languages", 40],
    ["funny_french", "Funny French", "16 funny french.html", "Translate funny French words and phrases into English and read the numbered slots to extract the clue.", "languages", 40],
    ["roam_around_britain", "Roam Around Britain", "17 roam around britain.html", "Map the Roman settlements and forts grid to modern towns and directions, then extract the clue.", "culture", 40],
    ["food_for_thought", "Food For Thought", "18 food for thought.html", "Match Mandarin characters and pinyin to English food words and extract the secret menu clue.", "codes", 40],
    ["what_a_picture", "What A Picture", "19 what a picture.html", "Identify the languages represented by emoji shortlists in the grid and extract the clue letters.", "languages", 40],
    ["a_language_safari", "A Language Safari", "20 a language safari.html", "Solve the Afrikaans crossword clues and read the numbered orange squares to extract the clue.", "codes", 40],
    ["igpay_atinlay", "Igpay Atinlay", "21 igpay atinlay.html", "Decode the Pig Latin letter from an undercover contact and submit your answers.", "codes", 40],
    ["stuck_in_the_compound", "Stuck In The Compound", "22 stuck in the compound.html", "Match the whiteboard words to the compound table and read the bracketed letters to extract the clue.", "languages", 40],
    ["sound_it_out", "Sound It Out", "23 sound it out.html", "Match IPA transcriptions to English words and read the numbered slots in order to extract the clue.", "codes", 40],
    ["animales_exoticos", "Animales Exóticos", "24 animales exoticos.html", "Match Spanish colour words to the exotic animals list and read the highlighted key letters.", "languages", 40],
    ["tradition_but_simplified", "Tradition, But Simplified", "25 tradition but simplified.html", "Match Traditional Chinese characters to their simplified equivalents and extract the clue.", "codes", 40],
    ["mozambique_field_guidebook", "Mozambique Field Guidebook", "26 mozambique field guidebook.html", "Fill in the missing words in the field guidebook, extract the bracketed letters, and submit your answers.", "culture", 40],
    ["postcard_phonetic_coast", "Postcard from the Phonetic Coast", "27 postcard from the phonetic coast.html", "Spot the NATO phonetic codewords hidden inside a holiday letter to extract a 4-letter puzzle word.", "codes", 40],
    ["the_bazo_clan", "The Bazo Clan", "28 hard the bazo clan.html", "Crack the Bazo clan’s secret language and table to decipher their intercepted message.", "codes", 120, "hard"],
    ["wer_bin_ich_medium", "Wer Bin Ich", "29 medium wer bin ich.html", "Identify German sports personalities from their clues and name patterns.", "culture", 80, "medium"],
    ["made_up_meats", "Made-Up Meats", "30 extreme made up meats.html", "Deduce vocabulary, word order, and comparison markers from example translations, complete the lined table, and answer the comprehension questions.", "languages", 240, "extreme"],
    ["it_cant_just_be_random_numbers", "It Can't Just Be Random Numbers", "31 hard it can't just be random numbers.html", "Decipher the intercepted numeric message to uncover the meeting details and location in Russia.", "codes", 160, "hard"],
  ];

  const PUZZLE_MAX = Object.fromEntries(PUZZLES.map(row => {
    const points = Number(row[5]);
    return [row[0], Number.isFinite(points) && points > 0 ? points : DEFAULT_MAX_POINTS];
  }));
  const TOTAL_MAX_POINTS = Object.values(PUZZLE_MAX).reduce((sum, n) => sum + n, 0);
  const DIFFICULTY_BY_ID = Object.fromEntries(PUZZLES.map(row => [row[0], row[6] || 'easy']));
  const DIFFICULTY_TOTALS = {easy: 0, medium: 0, hard: 0, extreme: 0};
  Object.values(DIFFICULTY_BY_ID).forEach(level => {
    if (Object.hasOwn(DIFFICULTY_TOTALS, level)) DIFFICULTY_TOTALS[level]++;
  });
  window.CipherQuestConfig = {
    puzzles: PUZZLES,
    puzzleMax: PUZZLE_MAX,
    totalMaxPoints: TOTAL_MAX_POINTS,
    puzzleCount: PUZZLES.length,
    difficultyById: DIFFICULTY_BY_ID,
    difficultyTotals: DIFFICULTY_TOTALS,
    getPuzzleMax(id) { return PUZZLE_MAX[id] || DEFAULT_MAX_POINTS; }
  };
  console.log('Cipher Quest configuration loaded:', PUZZLES.length, 'puzzles,', TOTAL_MAX_POINTS, 'maximum points');
})();