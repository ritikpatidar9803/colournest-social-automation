import { ContentCalendarItem } from '../models/ContentCalendarItem.js';

/**
 * 30-Day Content Calendar following exact distribution:
 * - 12 Educational (40%)
 * - 9 Fun & Engaging Activities (30%)
 * - 6 Product Promotions (20%)
 * - 3 Brand Awareness (10%)
 */
export const DEFAULT_30_DAY_CALENDAR = [
  // Educational (12)
  {
    dayNumber: 1,
    category: 'educational',
    topic: 'How Colouring Builds Pencil Grip & Pre-Writing Skills for Ages 2–4',
    angle: 'Explain to Indian parents how holding crayons strengthens little finger muscles before preschool writing.',
    targetAgeGroup: '2-4 years',
    suggestedFormat: 'carousel',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 2,
    category: 'fun_activities',
    topic: '15-Minute Screen-Free Evening Routine with Printable Colouring Sheets',
    angle: 'A calm post-school routine for busy moms and dads to replace mobile screen time.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 3,
    category: 'product_promo',
    topic: 'Instant Download: Printable Kids Colouring & Activity Ebooks',
    angle: 'Print at home in 2 minutes—unlimited reprints for siblings and playdates.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    productName: 'ColourNest Printable Activity Ebooks',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 4,
    category: 'educational',
    topic: 'Learning Colours & Shapes Naturally Through Play',
    angle: 'How toddlers aged 2–3 recognize primary colours faster when colouring familiar fruits and toys.',
    targetAgeGroup: '2-3 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 5,
    category: 'fun_activities',
    topic: 'Weekend Parent-Child Co-Colouring Challenge',
    angle: 'Print two copies of the same sheet—parent and child colour together and compare styles!',
    targetAgeGroup: '3-6 years',
    suggestedFormat: 'carousel',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 6,
    category: 'educational',
    topic: 'Boosting Focus & Patience in Preschoolers Without Forcing Them',
    angle: 'Completing a simple colouring page teaches kids aged 3–5 to finish what they start.',
    targetAgeGroup: '3-5 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 7,
    category: 'brand_awareness',
    topic: 'Why We Created ColourNest for Indian Parents',
    angle: 'Affordable, clutter-free, instant printable colouring books designed for Indian kids aged 2–6.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 8,
    category: 'educational',
    topic: 'Colour-by-Number: Early Maths & Number Recognition Made Fun',
    angle: 'Kids aged 4–6 learn numbers 1–10 effortlessly while revealing hidden animal pictures.',
    targetAgeGroup: '4-6 years',
    suggestedFormat: 'carousel',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 9,
    category: 'fun_activities',
    topic: 'Rainy Day Indoor Activity: Cute Animals & Jungle Colouring',
    angle: 'Keep energetic preschoolers happily engaged indoors with zero mess.',
    targetAgeGroup: '2-5 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 10,
    category: 'product_promo',
    topic: 'Age-Wise Activity Ebooks: Tailored for 2–3, 3–4 & 4–6 Years',
    angle: 'Not too hard, not too easy—pick the exact skill level your child enjoys.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'carousel',
    productName: 'ColourNest Age-Wise Ebook Collection',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 11,
    category: 'educational',
    topic: 'Hand-Eye Coordination: Tracing Lines Before Writing Alphabets',
    angle: 'Why curved and zig-zag tracing sheets prepare 3-year-olds for nursery & LKG.',
    targetAgeGroup: '3-4 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 12,
    category: 'fun_activities',
    topic: 'Travel-Friendly Printable Sheets for Train & Flight Journeys',
    angle: 'Pack 5 printed sheets and a box of crayons—stress-free family travel with toddlers.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 13,
    category: 'educational',
    topic: 'Emotional Calm: How Colouring Helps Overstimulated Toddlers Relax',
    angle: 'A gentle creative outlet after noisy playdates or over-excitement.',
    targetAgeGroup: '2-5 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 14,
    category: 'product_promo',
    topic: 'Save More with ColourNest Mega Activity Bundles',
    angle: 'Get 30+ printable pages in one download—hours of creative learning at a pocket-friendly price.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    productName: 'ColourNest Mega Activity Bundle',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 15,
    category: 'fun_activities',
    topic: 'Dinosaur & Space Adventure Colouring Day',
    angle: 'Spark curiosity about dinosaurs, rockets, and planets for curious 4–6 year olds.',
    targetAgeGroup: '4-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 16,
    category: 'educational',
    topic: 'Vocabulary Building While Colouring Everyday Objects',
    angle: 'Parents can name fruits, vehicles, and animals aloud while kids colour to grow early vocabulary.',
    targetAgeGroup: '2-4 years',
    suggestedFormat: 'carousel',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 17,
    category: 'brand_awareness',
    topic: 'Print Once, Print Again: Why Digital Colouring Ebooks Are Smarter',
    angle: 'Made a mistake? Just print another sheet! Eco-conscious and budget-friendly for Indian homes.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 18,
    category: 'educational',
    topic: 'Spatial Awareness Through Simple Kid-Friendly Mazes',
    angle: 'Easy mazes help 4–6 year olds plan ahead and build problem-solving confidence.',
    targetAgeGroup: '4-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 19,
    category: 'fun_activities',
    topic: 'DIY Fridge Art Gallery: Celebrate Your Child’s Colouring',
    angle: 'Pinning finished sheets on the fridge boosts self-esteem in preschoolers.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 20,
    category: 'product_promo',
    topic: 'ABC & Phonics Printable Colouring Book for Nursery & LKG',
    angle: 'Turn letter learning into a joyful colouring ritual for ages 3–5.',
    targetAgeGroup: '3-5 years',
    suggestedFormat: 'single',
    productName: 'ColourNest ABC Activity Pack',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 21,
    category: 'educational',
    topic: 'Bilateral Coordination: Why Holding Paper with One Hand Matters',
    angle: 'Simple occupational therapy insight for parents of toddlers learning to use both hands together.',
    targetAgeGroup: '2-4 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 22,
    category: 'fun_activities',
    topic: 'Playdate Idea: Mini Colouring Corner for Kids',
    angle: 'Print 10 sheets for a birthday party or playdate—instant hit with kids and parents.',
    targetAgeGroup: '3-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 23,
    category: 'educational',
    topic: 'Creativity Over Perfection: Why Scribbling Outside the Lines Is Healthy',
    angle: 'Reassuring 2–3 year old parents that messy colouring is a key milestone in self-expression.',
    targetAgeGroup: '2-3 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 24,
    category: 'product_promo',
    topic: 'Colour-by-Number Animals & Fruits Printable Packs',
    angle: 'Zero prep, instant PDF download—keep your 3–6 year old happily learning today.',
    targetAgeGroup: '3-6 years',
    suggestedFormat: 'carousel',
    productName: 'ColourNest Colour-by-Number Series',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 25,
    category: 'fun_activities',
    topic: 'Sunday Morning Story + Colouring Combo for Families',
    angle: 'Read a short bedtime or morning story and let your child colour the characters.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 26,
    category: 'educational',
    topic: 'Pattern Recognition & Logic Through Tracing & Shapes',
    angle: 'How early shape matching prepares preschoolers for kindergarten math.',
    targetAgeGroup: '3-5 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 27,
    category: 'brand_awareness',
    topic: '5 Minutes to Set Up, 45 Minutes of Happy Quiet Time',
    angle: 'How ColourNest helps working Indian parents create meaningful offline moments.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 28,
    category: 'educational',
    topic: 'Choosing Safe Crayons & Printable Paper for Toddlers',
    angle: 'Practical tips for parents: thick triangular crayons + A4 100gsm sheets for best results.',
    targetAgeGroup: '2-4 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 29,
    category: 'fun_activities',
    topic: 'Underwater Sea Creatures Colouring & Storytelling',
    angle: 'Let kids colour friendly whales, starfish, and turtles while making up ocean stories.',
    targetAgeGroup: '3-6 years',
    suggestedFormat: 'single',
    destinationUrl: 'https://www.colournest.in',
  },
  {
    dayNumber: 30,
    category: 'product_promo',
    topic: 'Try ColourNest Today: Instant Printable Fun at www.colournest.in',
    angle: 'Explore all age-appropriate colouring ebooks and activity bundles for ages 2–6.',
    targetAgeGroup: '2-6 years',
    suggestedFormat: 'single',
    productName: 'ColourNest Complete Store',
    destinationUrl: 'https://www.colournest.in',
  },
];

export async function ensureSeededCalendar() {
  const count = await ContentCalendarItem.countDocuments();
  if (count === 0) {
    await ContentCalendarItem.insertMany(DEFAULT_30_DAY_CALENDAR);
    return { seeded: true, count: DEFAULT_30_DAY_CALENDAR.length };
  }
  return { seeded: false, count };
}

/**
 * Picks a weighted category following 40% educational, 30% fun_activities, 20% product_promo, 10% brand_awareness.
 */
export function pickWeightedCategory(rand = Math.random()) {
  if (rand < 0.4) return 'educational';
  if (rand < 0.7) return 'fun_activities';
  if (rand < 0.9) return 'product_promo';
  return 'brand_awareness';
}

/**
 * Selects the least-recently-used active calendar topic, avoiding recently used IDs.
 */
export async function selectNextTopic({ category, excludeIds = [] } = {}) {
  await ensureSeededCalendar();
  const targetCategory = category || pickWeightedCategory();

  const query = {
    isActive: true,
    category: targetCategory,
    ...(excludeIds.length ? { _id: { $nin: excludeIds } } : {}),
  };

  let item = await ContentCalendarItem.findOne(query).sort({ usageCount: 1, lastUsedAt: 1, dayNumber: 1 });
  if (!item) {
    // Fallback across all active categories if filtered category is exhausted
    item = await ContentCalendarItem.findOne({
      isActive: true,
      ...(excludeIds.length ? { _id: { $nin: excludeIds } } : {}),
    }).sort({ usageCount: 1, lastUsedAt: 1, dayNumber: 1 });
  }
  return item;
}
