/**
 * Labelled queries for the site search (published ideas, meaning cutoff, aliases).
 * relevant is the idea or ideas that should come back.
 * Hard negatives must come back empty: nonsense, off-topic questions, and near-miss phrases.
 *
 * Paraphrases whose right idea sits past the cutoff, in the same band as nonsense, are not
 * in this list. docs/search-cutoff.md names them and gives their distances.
 */

export const positives = [
  { id: 'jabs', query: 'jabs', relevant: ['smallpox-vaccination-and-eradication'], kind: 'synonym' },
  { id: 'smallpox-vaccine', query: 'smallpox vaccine', relevant: ['smallpox-vaccination-and-eradication'], kind: 'synonym' },
  { id: 'aeroplane', query: 'aeroplane', relevant: ['powered-aeroplane-flight'], kind: 'synonym' },
  { id: 'airplane', query: 'airplane', relevant: ['powered-aeroplane-flight'], kind: 'synonym' },
  { id: 'cell-phone', query: 'cell phone', relevant: ['mobile-cellular-telephony'], kind: 'synonym' },
  { id: 'radio', query: 'radio', relevant: ['wireless-telegraphy-radio'], kind: 'synonym' },
  { id: 'splitting-atom', query: 'splitting the atom', relevant: ['nuclear-fission'], kind: 'synonym' },
  { id: 'higgs', query: 'Higgs boson', relevant: ['higgs-mechanism'], kind: 'synonym' },

  { id: 'tcpip', query: 'TCP/IP', relevant: ['internet-protocol-tcp'], kind: 'acronym' },
  { id: 'www', query: 'WWW', relevant: ['world-wide-web'], kind: 'acronym' },
  { id: 'dna', query: 'DNA', relevant: ['dna-double-helix'], kind: 'acronym' },
  { id: 'ivf', query: 'IVF', relevant: ['in-vitro-fertilisation-ivf'], kind: 'acronym' },
  { id: 'mri', query: 'MRI scan', relevant: ['mri'], kind: 'acronym' },
  { id: 'cat-scan', query: 'CAT scan', relevant: ['ct-scanning'], kind: 'acronym' },
  { id: 'led', query: 'LED lighting', relevant: ['blue-led-efficient-led-lighting'], kind: 'acronym' },

  { id: 'penicilin', query: 'penicilin', relevant: ['penicillin'], kind: 'misspelling' },
  { id: 'pasterization', query: 'pasterization', relevant: ['pasteurization'], kind: 'misspelling' },
  { id: 'telegrafe', query: 'telegrafe', relevant: ['wireless-telegraphy-radio'], kind: 'misspelling' },

  { id: 'internet-protocols', query: 'internet protocols', relevant: ['internet-protocol-tcp'], kind: 'paraphrase' },
  { id: 'sunlight', query: 'sunlight turned into electricity', relevant: ['solar-photovoltaic-electricity', 'photoelectric-effect-basis-of-solar-cells'], kind: 'paraphrase' },
  { id: 'charter', query: 'charter of english liberties', relevant: ['magna-carta'], kind: 'paraphrase' },
  { id: 'free-hospital', query: 'free hospital care in britain', relevant: ['national-health-service'], kind: 'paraphrase' },
  { id: 'keys', query: 'public and private keys', relevant: ['public-key-cryptography'], kind: 'paraphrase' },
  { id: 'heat-milk', query: 'heat milk so it keeps', relevant: ['pasteurization'], kind: 'paraphrase' },
  { id: 'fertiliser', query: 'fertiliser made from the air', relevant: ['haber-bosch-nitrogen-fixation'], kind: 'paraphrase' },
  { id: 'tiny-loans', query: 'tiny loans for poor people', relevant: ['microcredit'], kind: 'paraphrase' },
  { id: 'short-wheat', query: 'short wheat that yields more', relevant: ['semi-dwarf-wheat'], kind: 'paraphrase' },
  { id: 'human-rights', query: 'list of human rights after the war', relevant: ['universal-declaration-of-human-rights'], kind: 'paraphrase' },
  { id: 'prisoners', query: 'prisoners of war', relevant: ['geneva-conventions'], kind: 'paraphrase' },
  { id: 'germs', query: 'germs cause disease', relevant: ['germ-theory-tuberculosis-bacillus', 'pasteurization'], kind: 'paraphrase' },
  { id: 'xray', query: 'x-ray', relevant: ['x-ray-imaging'], kind: 'paraphrase' },
  { id: 'penicillin-title', query: 'Penicillin', relevant: ['penicillin'], kind: 'title' },
]

/**
 * Real paraphrases that sit past the cutoff, in the same distance band as hard negatives.
 * The gate does not require them to be found. The cutoff write-up lists their distances.
 */
export const outsideCutoff = [
  { id: 'mould', query: 'mould that cures infection', relevant: ['penicillin'] },
  { id: 'crates', query: 'crates that move from ship to train', relevant: ['intermodal-shipping-container'] },
  { id: 'rechargeable', query: 'phone battery you can recharge', relevant: ['lithium-ion-battery'] },
  { id: 'spacetime', query: 'gravity bends space and time', relevant: ['general-relativity'] },
  { id: 'factory', query: 'factory where the work comes to the worker', relevant: ['moving-assembly-line'] },
  { id: 'linked-pages', query: 'linked pages on a computer network', relevant: ['world-wide-web'] },
  { id: 'genetic-code', query: 'shape of the genetic code', relevant: ['dna-double-helix'] },
  { id: 'fittest', query: 'survival of the fittest', relevant: ['evolution-by-natural-selection'] },
]

/** Queries that must return nothing. */
export const negatives = [
  { id: 'zzqqxx', query: 'zzqqxx', kind: 'nonsense' },
  { id: 'asdfqwer', query: 'asdfqwer', kind: 'nonsense' },
  { id: 'qqqqqq', query: 'qqqqqq', kind: 'nonsense' },
  { id: 'xyzzy', query: 'xyzzy', kind: 'nonsense' },
  { id: 'blorp', query: 'blorp', kind: 'nonsense' },
  { id: 'zzzzzz', query: 'zzzzzz', kind: 'nonsense' },

  { id: 'banana-bread', query: 'banana bread recipe', kind: 'off-topic' },
  { id: 'premier-league', query: 'premier league scores', kind: 'off-topic' },
  { id: 'necktie', query: 'how to tie a necktie', kind: 'off-topic' },
  { id: 'password', query: 'reset my netflix password', kind: 'off-topic' },
  { id: 'key-lime', query: 'key lime pie', kind: 'off-topic' },

  { id: 'nuclear-family', query: 'nuclear family', kind: 'near-miss' },
  { id: 'web-of-lies', query: 'web of lies', kind: 'near-miss' },
  { id: 'cellular-respiration', query: 'cellular respiration', kind: 'near-miss' },
  { id: 'container-garden', query: 'container garden', kind: 'near-miss' },
  { id: 'assembly-choir', query: 'assembly of a choir', kind: 'near-miss' },
  { id: 'natural-yogurt', query: 'natural yogurt', kind: 'near-miss' },
  { id: 'flight-of-stairs', query: 'flight of stairs', kind: 'near-miss' },
  { id: 'steam-iron', query: 'steam iron for clothes', kind: 'near-miss' },
  { id: 'wallpaper-paste', query: 'wallpaper paste', kind: 'near-miss' },
  { id: 'jabberwocky', query: 'jabberwocky', kind: 'near-miss' },
  { id: 'board-game', query: 'board game night', kind: 'near-miss' },
  { id: 'credit-card', query: 'credit card rewards', kind: 'near-miss' },
  { id: 'positive-thinking', query: 'positive thinking', kind: 'near-miss' },
  { id: 'webbed-feet', query: 'webbed feet', kind: 'near-miss' },
  { id: 'ionic-bond', query: 'ionic bond', kind: 'near-miss' },
  { id: 'solar-system', query: 'planets in the solar system', kind: 'near-miss' },
]
