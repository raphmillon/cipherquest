(function () {
  'use strict';
  // Cipher Quest central puzzle catalogue. Add future puzzles here.
  const DEFAULT_MAX_POINTS = 40;
  const PUZZLES = [
    ["stuck_in_the_compound", "Stuck In The Compound", "a01 stuck in the compound.html", "Match the whiteboard words to the compound table and read the bracketed letters to extract the clue.", "languages", 40],   
    ["animales_exoticos", "Animales Exóticos", "a02 animales exoticos.html", "Match Spanish colour words to the exotic animals list and read the highlighted key letters.", "languages", 40],
    ["igpay_atinlay", "Igpay Atinlay", "a03 igpay atinlay.html", "Decode the Pig Latin letter from an undercover contact and submit your answers.", "codes", 40],
    ["sound_it_out", "Sound It Out", "a04 sound it out.html", "Match phonetic transcriptions to English words and read the numbered slots in order to extract the clue.", "codes", 40],
    ["food_for_thought", "Food For Thought", "a05 food for thought.html", "Match Mandarin characters and pinyin to English food words and extract the secret clue.", "codes", 40],
    ["eurosport", "Eurosport", "a06 eurosport.html", "Identify the language and English translation of each sport and read the numbered slots to extract the clue.", "languages", 40],
    ["eurecycling", "Eurecycling", "a07 eurecycling.html", "Identify the language and English translation of each labelled object and read the numbered slots to extract the clue.", "languages", 40],
    ["frantic_phonetic_fanatic", "A Frantic Phonetic Fanatic", "a08 a frantic phonetic fanatic.html", "Decode the hidden message in the undercover agent’s phonetic letter and submit your answers.", "codes", 40],
    ["culture_hopping", "Culture Hopping", "a09 culture hopping.html", "Match each festival date and event to its country of origin and read the numbered slots to extract the clue.", "culture", 40],
    ["multicultural_melodies", "Multicultural Melodies", "a10 multicultural melodies.html", "Match each song title to its language and read the numbered slots in order to extract the clue.", "culture", 40],
    ["cross_through_your_plans", "Cross Through Your Plans", "a11 cross through your plans.html", "Complete the crossword with local festival names and read the highlighted yellow letters to extract the clue.", "culture", 40],
    ["where_in_the_world", "Where in the World?", "a12 where in the world.html", "Match place name descriptions to city and town names and extract the clue from the highlighted letters.", "languages", 40],
    ["film_fiesta", "Film Fiesta", "a13 film fiesta.html", "Arrange the films on the festival board by language and extract the clue from the board.", "culture", 40],
    ["sorted", "Sorted", "a14 sorted.html", "Match each sentence beginning to the language it is written in, then extract the clue.", "languages", 40],
    ["borrowed", "Borrowed", "a15 borrowed.html", "Find the language each English word was borrowed from and extract the clue letters.", "languages", 40],
    ["funny_french", "Funny French", "a16 funny french.html", "Translate funny French words and phrases into English and read the numbered slots to extract the clue.", "languages", 40],
    ["roam_around_britain", "Roam Around Britain", "a17 roam around britain.html", "Map the Roman settlements and forts grid to modern towns and directions, then extract the clue.", "culture", 40],
    ["confusing_countries", "Confusing Countries", "a18 confusing countries.html", "Match country names written in their native scripts to their English names, then extract the clue.", "codes", 40],
    ["what_a_picture", "What A Picture", "a19 what a picture.html", "Identify the languages represented by emoji shortlists in the grid and extract the clue letters.", "languages", 40],
    ["a_language_safari", "A Language Safari", "a20 a language safari.html", "Solve the Afrikaans crossword clues and read the numbered orange squares to extract the clue.", "codes", 40],
    ["german_compound", "German Compound", "a21 german compound.html", "Combine pairs of German words to form animal names, then extract the clue from the table.", "languages", 40],
    ["rats", "A Plague of Rats", "a22 a plague of rats.html", "Work through the puzzle clues and submit your answers to solve the challenge.", "codes", 40],
    ["classroom_cultures", "Classroom Cultures", "a23 classroom cultures.html", "Match festival foods to the festivals they belong to, then extract the clue letters.", "culture", 40],
    ["bingo", "International Bingo", "a24 international bingo.html", "Translate numbers from multiple languages into English across 25 letter spaces and extract the clue.", "codes", 40],
    ["tradition_but_simplified", "Tradition, But Simplified", "a25 tradition but simplified.html", "Match Traditional Chinese characters to their simplified equivalents and extract the clue.", "codes", 40],
    ["mozambique_field_guidebook", "Mozambique Field Guidebook", "a26 mozambique field guidebook.html", "Fill in the missing words in the field guidebook, extract the bracketed letters, and submit your answers.", "culture", 40],
    ["postcard_phonetic_coast", "Postcard from the Phonetic Coast", "a27 postcard from the phonetic coast.html", "Spot the NATO phonetic codewords hidden inside a holiday letter to extract a 4-letter puzzle word.", "codes", 40],
    ["the_bazo_clan", "The Bazo Clan", "c01 the bazo clan.html", "Crack the Bazo clan’s secret language and table to decipher their intercepted message.", "codes", 120, "hard"],
    ["wer_bin_ich", "Wer Bin Ich", "b01 wer bin ich.html", "Identify German sports personalities from their clues and name patterns.", "culture", 80, "medium"],
    ["made_up_meats", "Made-Up Meats", "d01 made up meats.html", "Deduce vocabulary, word order, and comparison markers from example translations, complete the lined table, and answer the comprehension questions.", "languages", 240, "extreme"],
    ["it_cant_just_be_random_numbers", "It Can't Just Be Random Numbers", "c02 it can't just be random numbers.html", "Decipher the intercepted numeric message to uncover the meeting details and location in Russia.", "codes", 160, "hard"],
    ["easy_as_abc", "Easy As ABC", "c03 easy as abc.html", "Agent: “I barely got away, but I managed to grab this document from their office on my way out. I’m not sure whether it’s useful, but we’ve seen similar looking grids of seemingly random letters dotted across town.”", "codes", 160, "hard"],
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
  // Shared difficulty unlock requirements.
  const UNLOCK_RULES = {
    medium: { solved: 5 },
    hard: { solved: 12 },
    extreme: { solved: 15, hard: 1 }
  };
  window.CipherQuestConfig = {
    puzzles: PUZZLES,
    unlockRules: UNLOCK_RULES,
    puzzleMax: PUZZLE_MAX,
    totalMaxPoints: TOTAL_MAX_POINTS,
    puzzleCount: PUZZLES.length,
    difficultyById: DIFFICULTY_BY_ID,
    difficultyTotals: DIFFICULTY_TOTALS,
    getPuzzleMax(id) { return PUZZLE_MAX[id] || DEFAULT_MAX_POINTS; }
  };
  console.log('Cipher Quest configuration loaded:', PUZZLES.length, 'puzzles,', TOTAL_MAX_POINTS, 'maximum points');
})();