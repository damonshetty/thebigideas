/**
 * Fixed phrases for the nine scored categories. "New Ideas" is not a suggestion:
 * every accepted submission already goes there, ranked by votes only.
 * The wording matches the category descriptions in src/seed.ts, plus a few plain
 * examples so the local model has something to compare. These phrases are not
 * rewritten per submission.
 */
export const CATEGORY_PROTOTYPES = [
  {
    slug: 'everyday-technology',
    name: 'Inventions: everyday technology',
    text: 'Inventions: everyday technology. Objects and tools that changed daily life. Household machines, appliances, containers, tools people use at home.',
  },
  {
    slug: 'medicine-and-health',
    name: 'Medicine and health',
    text: 'Medicine and health. Treatments, practices and discoveries that improved health. Drugs, vaccines, hospitals, infection, surgery, disease, clinics and patients.',
  },
  {
    slug: 'communication-and-computing',
    name: 'Communication and computing',
    text: 'Communication and computing. Ways we share information and compute. Networks, computers, messages, software and the internet.',
  },
  {
    slug: 'energy-and-transport',
    name: 'Energy and transport',
    text: 'Energy and transport. How we power things and move around. Fuel, electricity, engines, vehicles, ships and travel.',
  },
  {
    slug: 'scientific-breakthroughs',
    name: 'Scientific breakthroughs',
    text: 'Scientific breakthroughs. Theories and discoveries about how the world works. Physics, chemistry, biology and experiments.',
  },
  {
    slug: 'concepts',
    name: 'Concepts and ways of thinking',
    text: 'Concepts and ways of thinking. Mental tools and frameworks. A way of reasoning, a method, a principle people use to decide.',
  },
  {
    slug: 'business-ideas',
    name: 'Business ideas and models',
    text: 'Business ideas and models. Ways of organising trade and work. Companies, markets, prices, shops and employment.',
  },
  {
    slug: 'social-and-political-ideas',
    name: 'Social and political ideas',
    text: 'Social and political ideas. Ideas about how societies run. Laws, rights, government, votes and public institutions.',
  },
  {
    slug: 'food-and-agriculture',
    name: 'Food and agriculture',
    text: 'Food and agriculture. How we grow, keep and share food. Crops, farms, soil, harvest and cooking.',
  },
]

export function prototypeTexts() {
  return CATEGORY_PROTOTYPES.map((item) => item.text)
}
