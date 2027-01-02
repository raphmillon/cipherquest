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
    ["le_zoo_de_lyon", "Le Zoo de Lyon", "a28 le zoo de lyon.html", "Give each animal its French adjective back, making sure they agree.", "languages", 40, "easy"],
    ["wer_bin_ich", "Wer Bin Ich", "b01 wer bin ich.html", "Identify German sports personalities from their clues and name patterns.", "culture", 80, "medium"],
    ["join_the_dots", "Join The Dots", "b02 join the dots.html", "Join the dots and translate the Chinese characters to pinyin to reveal the target’s location?", "codes", 80, "medium"],
    ["street_talk", "Street Talk", "b03 street talk.html", "Explore French street talk in order to decipher the secret message", "languages", 80, "medium"],
    ["getaway", "The Getaway", "b04 the getaway.html", "Decode Chinese vehicle names from their literal meanings and extract the final form of transport.", "codes", 80, "medium"],
    ["hidden_numbers", "H1dd3n Numb3r5", "b05 hidden numbers.html", "Crack the 10-digit safe code hidden in the cryptic poem and decode the clue.", "codes", 80, "medium"],
    ["old_macdonald", "Old MacDonald", "b06 old macdonald.html", "Match animals to their sounds in different languages and extract the bracketed key letters.", "languages", 80, "medium"],
    ["east_west_wheres_best", "East, West, Where's Best?", "b07 east west where is best.html", "Match Chinese place names to their positions on the map and extract the highlighted key letters.", "culture", 80, "medium"],
    ["binary_signal", "Binary Signal", "b08 binary signal.html", "Translate the binary-style signal in a Bosnian and Slovakian context to send an SOS.", "codes", 80, "medium"],
    ["les_celebrites_secretes", "Les Célébrités Secrètes", "b09 les celebrites secretes.html", "Identify French celebrities from their clues and read the numbered slots to extract the clue.", "culture", 80, "medium"],
    ["le_bistro", "Le Bistro", "b10 le bistro.html", "Answer menu riddles in French and collect the first letters of each answer to extract the clue.", "languages", 80, "medium"],
    ["only_connect_etymologies", "Only Connect Etymologies", "b11 only connect ethymologies.html", "Find the shared etymological origins between word pairs and read the bracketed letters in order.", "languages", 80, "medium"],
    ["ordered_abjad", "Ordered Abjad", "b12 ordered abjad.html", "Place Arabic words into the 4x4 grid by shared first and last letters and extract the clue.", "codes", 80, "medium"],
    ["shape_shifters", "Shape Shifters", "b13 shape shifters.html", "Use the given shape-and-letter translations to decode the rest of the phrases and extract the clue.", "codes", 80, "medium"],
    ["seasons_of_change", "Seasons Of Change", "b14 seasons of change.html", "Translate Persian festival dates to the Gregorian calendar and extract the numbered key letters.", "culture", 80, "medium"],
    ["binary_bumps", "Binary Bumps", "b15 binary bumps.html", "Decode the binary-digit bakery messages to uncover the hidden clue and submit your answers.", "codes", 80, "medium"],
    ["pixel_problems", "Pixel Problems", "b16 pixel problems.html", "Read the faulty station boards to find the agent’s train and unlock her ticket.", "languages", 80, "medium"],
    ["russian_dolls_named", "Russian Dolls Stage 1: Named", "b17 russian dolls part 1.html", "Transliterate the gang members’ Russian names to uncover the clue.", "languages", 80, "medium"],
    ["keep_your_friends_close", "Keep Your Friends Close", "b18 keep your friends close.html", "Spot the false friends and work out what your friend should have said.", "languages", 80, "medium"],
    ["dutch_canal_conundrum", "Dutch Canal Conundrum", "b19 dutch canal conundrum.html", "Dredge an Amsterdam canal and log what you find, in Dutch.", "languages", 80, "medium"],
    ["ramadan_recipes", "Ramadan Recipes", "b20 ramadan recipes.html", "Complete the recipes for a grand Iftar party.", "languages", 80, "medium"],
    ["lost_in_the_lakes", "Lost In The Lakes", "b21 lost in the lakes.html", "Translate Polish farm sentences and noun cases, then extract the numbered key letters to solve the clues.", "languages", 90, "medium"],
    ["a_bit_got_bit", "A Bit Got Bit", "b22 a bit got bit.html", "A dog has chewed our research. Can you pair up the pictures again?", "languages", 80, "medium"],
    ["sierra_the_spider", "Sierra The Spider", "b23 sierra the spider.html", "Translate Sierra’s multilingual directions, trace her web and uncover her master password.", "languages", 80, "medium"],
    ["double_trouble", "Double Trouble", "b24 double trouble.html", "Work out what the arrows mean and complete the intercepted chart.", "languages", 80, "medium"],
    ["pearl_divers_logbook", "The Pearl Diver’s Logbook", "b25 the pearl divers logbook.html", "Name the landmarks of Bahrain in a pearl diver’s logbook and uncover an ancient name.", "culture", 80, "medium"],
    ["the_bazo_clan", "The Bazo Clan", "c01 the bazo clan.html", "Crack the Bazo clan’s secret language and table to decipher their intercepted message.", "codes", 120, "hard"],
    ["it_cant_just_be_random_numbers", "It Can't Just Be Random Numbers", "c02 it can't just be random numbers.html", "Decipher the intercepted numeric message to uncover the meeting details and location in Russia.", "codes", 160, "hard"],
    ["easy_as_abc", "Easy As ABC", "c03 easy as abc.html", "Decipher a series of As, Bs and Cs in order to reveal the secret message.", "codes", 120, "hard"],
    ["agree_to_disagree", "Agree To Disagree", "c04 agree to disagree.html", "Add endings to words in a variety of languages in order to decipher the secret message.", "languages", 120, "hard"],
    ["a_puzzling_week", "A Puzzling Week", "c05 a puzzling week.html", "Explore Japanese language and poetry to solve the puzzle.", "languages", 120, "hard"],
    ["animathematics", "Animathematics", "c06 animathematics.html", "Decode this number-based cipher based on basic German, French and Spanish words and open the locked computer.", "codes", 120, "hard"],
    ["elementary", "Elementary", "c07 elementary.html", "Solve the anagrams and find out the missing element", "codes", 120, "hard"],
    ["my_lips_arent_sealed", "My Lips Aren’t Sealed", "c08 my lips arent sealed.html", "Read the suspect's lips to decode the secret message", "codes", 120, "hard"],
    ["lost_in_translation", "Lost In Translation", "c09 lost in translation.html", "Work out this made-up language's logic and apply it to identify the secret code", "languages", 120, "hard"],
    ["sos", "SOS", "c10 arabic sos.html", "Explore Arabic language and culture in order to find the hidden message", "languages", 120, "hard"],
    ["ser_estarban", "Ser Estarban & Rohabertenero", "c11 ser estarban and rohabertenero.html", "Apply your knowledge of Spanish verbs in order to crack the code.", "languages", 120, "hard"],
    ["we_are_not_friends", "We Are Not Friends", "c12 we are not friends.html", "Identify the false friends in French and Italian in order to solve the puzzle", "languages", 120, "hard"],
    ["code_switching_it_up", "Code-switching It Up", "c13 code switching it up.html", "Deduce the code-switching rules between Languages A and B and translate the target sentence.", "languages", 120, "hard"],
    ["give_me_a_sign", "Give Me A Sign", "c14 give me a sign.html", "Three silent films, three signed codes. Can you unlock them all?", "languages", 120, "hard"],
    ["selkanth_patrol", "Selkanth Patrol", "c15 selkanth patrol.html", "A patrol is missing. Follow their orders across the grid before nightfall.", "languages", 120, "hard"],
    ["counting_in_the_arctic", "Counting in the Arctic", "c16 counting in the arctic.html", "Crack the Kaktovik numerals and answer an Inuit student's sums.", "codes", 120, "hard"],
    ["fingertips_in_tokyo", "Fingertips in Tokyo", "c17 fingertips in tokyo.html", "Read and write Japanese braille, one fingertip at a time.", "codes", 150, "hard"],
    ["made_up_meats", "Made-Up Meats", "d01 made up meats.html", "Deduce vocabulary, word order, and comparison markers from example translations, complete the lined table, and answer the comprehension questions.", "languages", 240, "extreme"],
    ["sneaky_spies", "Sneaky Spies", "d02 sneaky spies.html", "Work out some of the words in a made-up language and translate the coded message.", "codes", 320, "extreme"],
    ["mangled", "Mangled", "d03 mangled.html", "Complete the Manglish and English conversation transcript and translation using the given phrases to extract the clue.", "languages", 240, "extreme"],
    ["miskvit_mayhem", "Miskvit Mayhem", "d04 miskvit mayhem.html", "Translate sentences between Miskvit and English using the example keys, extract the numbered key letters, and uncover the password.", "languages", 240, "extreme"],
    ["ethiopian_excursion", "Ethiopian Excursion", "d05 ethiopian excursion.html", "Translate Ge’ez country names on the airport gates grid using the departures board and read the highlighted column to find the clue.", "languages", 240, "extreme"],
    ["ultimate_chess", "Ultimate Chess", "d06 ultimate chess.html", "Fill in the promotion table of the largest chess game in history and uncover its hidden message.", "languages", 240, "extreme"],
    ["manam_talk", "Manam Talk", "d07 manam talk.html", "Find out who lives where on a volcanic island, describe a new house in Manam Pile and uncover a hidden flag.", "languages", 240, "extreme"],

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
  // One badge colour per difficulty on every puzzle page.
  const BADGE_COLOURS = { easy: '#15803d', medium: '#d97706', hard: '#b91c1c', extreme: '#000000' };
  document.addEventListener('DOMContentLoaded', () => {
    const badge = document.querySelector('.difficulty-badge');
    if (!badge) return;
    const file = decodeURIComponent(location.pathname.split('/').pop());
    const row = PUZZLES.find(r => r[2] === file);
    const level = row ? (row[6] || 'easy') : badge.textContent.trim().toLowerCase();
    if (!BADGE_COLOURS[level]) return;
    badge.textContent = level;
    badge.style.cssText += `;background:${BADGE_COLOURS[level]};color:#fff;border:1px solid rgba(255,255,255,.45)`;
  });
})();