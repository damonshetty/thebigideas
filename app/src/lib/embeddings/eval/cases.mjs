/**
 * Real queries over the research ideas. expected is the idea that should come back.
 * Some share words with the title (keyword can find them). Some, like "jabs", do not.
 */
export const cases = [
  { id: 'jabs', query: 'jabs', expected: ['smallpox-vaccination-and-eradication'] },
  { id: 'aeroplane', query: 'aeroplane', expected: ['powered-aeroplane-flight'] },
  { id: 'internet-protocols', query: 'internet protocols', expected: ['internet-protocol-tcp'] },
  { id: 'mould', query: 'mould that cures infection', expected: ['penicillin'] },
  { id: 'splitting-atom', query: 'splitting the atom', expected: ['nuclear-fission'] },
  { id: 'sunlight', query: 'sunlight turned into electricity', expected: ['solar-photovoltaic-electricity'] },
  { id: 'prisoners', query: 'prisoners of war', expected: ['geneva-conventions'] },
  { id: 'genetic-code', query: 'shape of the genetic code', expected: ['dna-double-helix'] },
  { id: 'rechargeable', query: 'phone battery you can recharge', expected: ['lithium-ion-battery'] },
  { id: 'heat-milk', query: 'heat milk so it keeps', expected: ['pasteurization'] },
  { id: 'charter', query: 'charter of english liberties', expected: ['magna-carta'] },
  { id: 'free-hospital', query: 'free hospital care in britain', expected: ['national-health-service'] },
  { id: 'keys', query: 'public and private keys', expected: ['public-key-cryptography'] },
  { id: 'spacetime', query: 'gravity bends space and time', expected: ['general-relativity'] },
  { id: 'linked-pages', query: 'linked pages on a computer network', expected: ['world-wide-web'] },
  { id: 'fertiliser', query: 'fertiliser made from the air', expected: ['haber-bosch-nitrogen-fixation'] },
  { id: 'tiny-loans', query: 'tiny loans for poor people', expected: ['microcredit'] },
  { id: 'short-wheat', query: 'short wheat that yields more', expected: ['semi-dwarf-wheat'] },
  { id: 'crates', query: 'crates that move from ship to train', expected: ['intermodal-shipping-container'] },
  { id: 'factory', query: 'factory where the work comes to the worker', expected: ['moving-assembly-line'] },
  { id: 'fittest', query: 'survival of the fittest', expected: ['evolution-by-natural-selection'] },
  { id: 'human-rights', query: 'list of human rights after the war', expected: ['universal-declaration-of-human-rights'] },
]
