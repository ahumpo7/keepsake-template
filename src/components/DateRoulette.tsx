import React, { useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { 
  Dices, 
  Sparkles, 
  Heart, 
  RefreshCw, 
  Calendar, 
  MapPin, 
  BookmarkPlus, 
  Check, 
  Flame, 
  Smile, 
  Coffee,
  Utensils,
  Compass
} from 'lucide-react';
import { Memory, BucketListItem } from '../types';
import { isVideoMedia, getVideoEmbedDetails, formatImageUrl } from '../utils/imageUrl';

interface DateRouletteProps {
  memories: Memory[];
  onSelectMemory: (memory: Memory) => void;
  coupleName: string;
  onAddBucketItem?: (item: Omit<BucketListItem, 'id' | 'createdAt'>) => void;
  isUnlocked?: boolean;
  onOpenUnlockModal?: () => void;
}

export type IdeaCategory = 'all' | 'spicy' | 'cozy' | 'food' | 'romantic' | 'adventure' | 'playful';

export interface DateIdea {
  id: string;
  title: string;
  description: string;
  vibe: string;
  emoji: string;
  category: 'spicy' | 'cozy' | 'food' | 'romantic' | 'adventure' | 'playful';
  locationHint?: string;
}

const CATEGORY_TABS: { label: string; value: IdeaCategory; emoji: string }[] = [
  { label: 'All Ideas', value: 'all', emoji: '🎲' },
  { label: 'Spicy & Flirty', value: 'spicy', emoji: '🔥' },
  { label: 'Cozy at Home', value: 'cozy', emoji: '🕯️' },
  { label: 'Food & Dining', value: 'food', emoji: '🍽️' },
  { label: 'Romantic', value: 'romantic', emoji: '💖' },
  { label: 'Outdoor Adventure', value: 'adventure', emoji: '🌲' },
  { label: 'Playful & Fun', value: 'playful', emoji: '🎯' },
];

export const DATE_IDEAS: DateIdea[] = [
  // ==========================================
  // --- 1. SPICY & FLIRTY (HOT & INTIMATE) ---
  // ==========================================
  {
    id: 'spicy-sensual-massage',
    title: 'Sensual Warm-Oil Couples Massage',
    description: 'Warm scented massage oils (coconut, vanilla, or lavender), dim the lights to candle glow, put on sultry acoustic beats, and take turns giving long, uninterrupted full-body massages.',
    vibe: 'Sensual & Intimate',
    emoji: '💆‍♂️',
    category: 'spicy',
  },
  {
    id: 'spicy-strangers-bar',
    title: 'Pretend We Are Strangers at a Dim Hotel Bar',
    description: 'Arrive separately at a classy dimly lit hotel bar, sit at opposite ends, make intense eye contact, and pick each other up with fake personas and smooth flirt lines.',
    vibe: 'Thrilling & Seductive',
    emoji: '🍸',
    category: 'spicy',
    locationHint: 'Upscale Hotel Lounge / Speakeasy',
  },
  {
    id: 'spicy-strip-poker',
    title: 'Strip Poker or Strip Blackjack Showdown',
    description: 'Deal the cards and pour your favorite drinks. Every lost hand or bust requires removing an article of clothing until one (or both!) of you is completely bare.',
    vibe: 'Playful & Steamy',
    emoji: '🃏',
    category: 'spicy',
  },
  {
    id: 'spicy-blindfolded-touch',
    title: 'Blindfolded Sensory & Touch Game',
    description: 'One partner wears a soft blindfold while the other uses ice cubes, warm breath, soft fingertips, and slow teasing kisses to awaken every single nerve.',
    vibe: 'High Anticipation & Goosebumps',
    emoji: '🙈',
    category: 'spicy',
  },
  {
    id: 'spicy-bubble-bath-champagne',
    title: 'Midnight Candlelit Bubble Bath for Two',
    description: 'Fill the tub with steaming water, mounds of aromatic bubbles, floating rose petals, and chilled champagne. Soak together chest-to-chest in the warm water.',
    vibe: 'Steamy & Luxurious',
    emoji: '🛁',
    category: 'spicy',
  },
  {
    id: 'spicy-truth-or-dare',
    title: 'Couples Truth or Dare: Bedroom Edition',
    description: 'Take turns asking completely uncensored, juicy intimate questions or giving daring 60-second physical dares that you must obey.',
    vibe: 'Daring & Revealing',
    emoji: '🔥',
    category: 'spicy',
  },
  {
    id: 'spicy-whispered-dares',
    title: 'Secret Whispered Dares Over Dinner',
    description: 'Go out to an upscale dinner and spend the entire meal secretly leaning in to whisper naughty thoughts and tempting dares under the table.',
    vibe: 'Teasing & Dangerous',
    emoji: '🤫',
    category: 'spicy',
    locationHint: 'Cozy Candlelit Restaurant',
  },
  {
    id: 'spicy-lingerie-runway',
    title: 'Romantic Lingerie & Outfit Fashion Show',
    description: 'Turn your bedroom into a private runway; model your favorite sultry pieces, turn the music up loud, and celebrate each other with breathless compliments.',
    vibe: 'Seductive & Confident',
    emoji: '💋',
    category: 'spicy',
  },
  {
    id: 'spicy-skinny-dipping',
    title: 'Midnight Skinny Dipping Under the Stars',
    description: 'Find a secluded lake, private pool, or quiet ocean cove late at night. Strip down, leave your clothes on the sand, and plunge into the cool water together.',
    vibe: 'Wild & Unforgettable',
    emoji: '🌊',
    category: 'spicy',
    locationHint: 'Secluded Lake / Private Shore',
  },
  {
    id: 'spicy-recreate-steamy-kiss',
    title: 'Recreate Our Steamiest Make-Out Session',
    description: 'Recreate the exact songs, setting, and chemistry of your most passionate, unforgettable make-out session, starting slow and letting the heat build.',
    vibe: 'Electric & Nostalgic',
    emoji: '💄',
    category: 'spicy',
  },
  {
    id: 'spicy-silk-scarf-kisses',
    title: 'Silk Scarf & Kisses Map',
    description: 'Use a soft silk scarf to gently tie hands or blindfold, while taking time to trace a map of warm, slow kisses from collarbones down to toes.',
    vibe: 'Slow Burn & Passionate',
    emoji: '🧣',
    category: 'spicy',
  },
  {
    id: 'spicy-bedroom-strawberries',
    title: 'Bedroom Picnic with Strawberries & Whipped Cream',
    description: 'Lay out a plush blanket on the bed with chocolate-dipped strawberries, whipped cream, ripe grapes, and wine for a playful, sweet feeding session.',
    vibe: 'Indulgent & Sweet',
    emoji: '🍓',
    category: 'spicy',
  },
  {
    id: 'spicy-candlelit-shower',
    title: 'Steamy Candlelit Shower Together',
    description: 'Turn off all bathroom lights, illuminate the shower stall with soft tea candles, and take a long, relaxing warm shower gently washing each other.',
    vibe: 'Intimate & Rejuvenating',
    emoji: '🚿',
    category: 'spicy',
  },
  {
    id: 'spicy-fantasy-sharing',
    title: 'Intimate Bucket List & Secret Fantasy Jar',
    description: 'Each write down 3 secret fantasies or things you have always wanted to try together on folded paper slips, draw one from a bowl, and bring it to life tonight.',
    vibe: 'Vulnerable & Passionate',
    emoji: '🗝️',
    category: 'spicy',
  },
  {
    id: 'spicy-private-dance',
    title: 'Slow Seduction & Private Lap Dance',
    description: 'Turn down the lights, queue up a slow, bass-heavy R&B track, and give your partner an unforgettable, captivating private dance.',
    vibe: 'Sultry & Bold',
    emoji: '👠',
    category: 'spicy',
  },
  {
    id: 'spicy-5-min-no-touch',
    title: 'Temptation: The 5-Minute No-Touch Rule',
    description: 'Lie close together in minimal clothing. You are allowed to whisper, tease, and stare as deeply as you want, but neither is allowed to touch for 5 full minutes!',
    vibe: 'Pure Anticipation',
    emoji: '⏳',
    category: 'spicy',
  },
  {
    id: 'spicy-all-day-in-bed',
    title: 'All-Day Bed In: Cancel All Plans',
    description: 'Cancel all weekend obligations, silence phones, order lavish brunch delivery right to the bedroom, and spend the entire 24 hours tangled in bedsheets.',
    vibe: 'Cozy & Seductive',
    emoji: '🛌',
    category: 'spicy',
  },
  {
    id: 'spicy-ice-heat-play',
    title: 'Electric Temperature Play (Ice & Warmth)',
    description: 'Alternate smooth ice cubes and warm breath down the neck, shoulders, and spine to create shivering waves of goosebumps.',
    vibe: 'Sensory & Electric',
    emoji: '🧊',
    category: 'spicy',
  },

  // ==========================================
  // --- 2. FOOD & DINING EXPERIENCES ---
  // ==========================================
  {
    id: 'food-progressive-dinner',
    title: 'Progressive 3-Course Dinner Crawl',
    description: 'Get cocktails & appetizers at spot #1, your main courses at spot #2, and decadent dessert at spot #3.',
    vibe: 'Foodie Adventure',
    emoji: '🍽️',
    category: 'food',
    locationHint: 'Downtown / Restaurant Row',
  },
  {
    id: 'food-pizza-pasta',
    title: 'From-Scratch Pizza or Pasta Night',
    description: 'Put on Italian jazz, uncork wine, get flour on your aprons, and knead homemade pizza dough or fresh pasta together.',
    vibe: 'Playful & Delicious',
    emoji: '🍕',
    category: 'food',
  },
  {
    id: 'food-farmers-market',
    title: 'Farmers Market Cook-Off Challenge',
    description: 'Stroll through a local morning farmers market, pick 3 fresh mystery seasonal ingredients, and invent a gourmet lunch.',
    vibe: 'Fresh & Collaborative',
    emoji: '🍓',
    category: 'food',
  },
  {
    id: 'food-sushi-night',
    title: 'DIY Sushi Rolling Masterclass',
    description: 'Grab nori, sushi rice, avocado, spicy tuna/salmon, and rolling mats to roll your own gourmet sushi creations.',
    vibe: 'Hands-On & Delicious',
    emoji: '🍣',
    category: 'food',
  },
  {
    id: 'food-wine-cheese',
    title: 'Artisan Cheese & Wine Flight Tasting',
    description: 'Pick out 4 distinctive cheeses, fresh honeycomb, crackers, and two bottles of wine. Rate each pairing like snobby sommeliers!',
    vibe: 'Sophisticated & Cozy',
    emoji: '🧀',
    category: 'food',
  },
  {
    id: 'food-dessert-drive',
    title: 'Late Night Dessert Drive',
    description: 'Hop in the car in comfy hoodies, grab late-night milkshakes or hot churros, and drive around with your favorite songs.',
    vibe: 'Cozy & Deep Talks',
    emoji: '🍦',
    category: 'food',
  },
  {
    id: 'food-fondue-feast',
    title: 'Decadent Fondue Feast',
    description: 'Melt warm Gruyère cheese for dipping warm crusty baguette and apples, followed by melted chocolate for strawberries and marshmallows.',
    vibe: 'Indulgent & Romantic',
    emoji: '🫕',
    category: 'food',
  },
  {
    id: 'food-korean-bbq',
    title: 'Korean BBQ or Sizzling Hot Pot',
    description: 'Enjoy a 2-hour interactive feast where you grill savory marinated meats or simmer fresh noodles at your own table.',
    vibe: 'Lively & Satisfying',
    emoji: '🍲',
    category: 'food',
  },
  {
    id: 'food-breakfast-dinner',
    title: 'Breakfast for Dinner in Silk Pajamas',
    description: 'Slip into your comfiest pajamas at 7 PM and flip a mountain of blueberry pancakes, crispy bacon, and French toast.',
    vibe: 'Comfort & Warmth',
    emoji: '🥞',
    category: 'food',
  },
  {
    id: 'food-ice-cream-crawl',
    title: '3-Shop Ice Cream Crawl',
    description: 'Hit 3 local scoop shops in one evening, getting one single unique flavor scoop at each to crown the reigning champion.',
    vibe: 'Sweet & Playful',
    emoji: '🍨',
    category: 'food',
  },
  {
    id: 'food-cocktail-chemistry',
    title: 'Signature Cocktail Chemistry Lab',
    description: 'Buy fresh juices, fresh rosemary/mint, bitters, and spirits. Invent and name custom cocktails inspired by each other.',
    vibe: 'Creative & Tipsy',
    emoji: '🍸',
    category: 'food',
  },
  {
    id: 'food-taco-truck-midnight',
    title: 'Midnight Street Taco Run',
    description: 'Sneak out late for authentic street tacos with cilantro, onions, and spicy salsa, eating right on the car hood.',
    vibe: 'Spontaneous & Craving-Satisfier',
    emoji: '🌮',
    category: 'food',
  },
  {
    id: 'food-ramen-bar',
    title: 'Late-Night Gourmet Ramen Bar',
    description: 'Elevate rich broth with soft-boiled soy eggs, chashu pork or mushrooms, sweet corn, chili crisp, and scallions at 1 AM.',
    vibe: 'Cozy & Savory',
    emoji: '🍜',
    category: 'food',
  },
  {
    id: 'food-french-macarons',
    title: 'Bake Homemade French Macarons',
    description: 'Whisk almond flour, meringue, and velvety buttercream fillings, piping colorful delicate macarons together.',
    vibe: 'Sweet & Challenging',
    emoji: '🧑‍🍳',
    category: 'food',
  },
  {
    id: 'food-churro-dipping',
    title: 'Churros & Spanish Drinking Chocolate',
    description: 'Fry or heat golden cinnamon-sugar churros and dip them into thick, velvety dark drinking chocolate.',
    vibe: 'Warm & Sweet',
    emoji: '🥨',
    category: 'food',
  },
  {
    id: 'food-seafood-boil',
    title: 'Newspaper Backyard Seafood Boil',
    description: 'Spread newspaper over the table, dump spiced Gulf shrimp, sweet corn on the cob, red potatoes, and sausage, and feast with bare hands.',
    vibe: 'Messy & Festive',
    emoji: '🦞',
    category: 'food',
  },
  {
    id: 'food-grilled-cheese-bar',
    title: 'Gourmet Grilled Cheese & Tomato Bisque',
    description: 'Gruyère, aged white cheddar, sourdough, applewood bacon, and caramelized onions served with steaming roasted tomato bisque.',
    vibe: 'Warm Comfort Food',
    emoji: '🥪',
    category: 'food',
  },
  {
    id: 'food-dim-sum-brunch',
    title: 'Dim Sum Dumpling Extravaganza',
    description: 'Pick steaming bamboo carts filled with soup dumplings, crispy scallion pancakes, pork buns, and jasmine tea.',
    vibe: 'Lively & Delicious',
    emoji: '🥟',
    category: 'food',
  },
  {
    id: 'food-speakeasy-hunt',
    title: 'Hidden Speakeasy Password Hunt',
    description: 'Find a secret cocktail bar hidden behind a telephone booth, bookshelf, or barber shop and sample prohibition-era craft drinks.',
    vibe: 'Mysterious & Cool',
    emoji: '🕵️',
    category: 'food',
    locationHint: 'Hidden Downtown Speakeasy',
  },

  // ==========================================
  // --- 3. ROMANTIC & SWEET EXPERIENCES ---
  // ==========================================
  {
    id: 'rom-sunset-picnic',
    title: 'Sunset Picnic & Pastries',
    description: 'Pack a plush blanket, her favorite bakery pastries, and sparkling cider to watch the sky paint itself in gold and magenta.',
    vibe: 'Romantic & Peaceful',
    emoji: '🥐',
    category: 'romantic',
    locationHint: 'Scenic Overlook / Lakefront',
  },
  {
    id: 'rom-living-room-picnic',
    title: 'Candlelit Living Room Living-Picnic',
    description: 'Move the coffee table, scatter pillows and fairy lights, order fancy takeout, and play slow acoustic vinyl tracks.',
    vibe: 'Ultra Romantic',
    emoji: '🕯️',
    category: 'romantic',
  },
  {
    id: 'rom-36-questions',
    title: '36 Questions to Fall in Love',
    description: 'Light candles, pour wine, and take turns answering the famous psychology intimacy questions that bring couples closer than ever.',
    vibe: 'Deep & Soulful',
    emoji: '💖',
    category: 'romantic',
  },
  {
    id: 'rom-stargazing',
    title: 'Stargazing Blanket Night',
    description: 'Drive past city lights with a thermos of hot cocoa and warm quilts in the truck bed or meadow to count shooting stars.',
    vibe: 'Dreamy & Sweet',
    emoji: '✨',
    category: 'romantic',
    locationHint: 'Dark Sky Park / Summit',
  },
  {
    id: 'rom-slow-dance',
    title: 'Kitchen Slow Dance in Socks',
    description: 'Dim the overhead lights, cue up slow soul ballads, and hold each other tight for an impromptu slow dance in the kitchen.',
    vibe: 'Heartfelt & Tender',
    emoji: '💃',
    category: 'romantic',
  },
  {
    id: 'rom-fancy-hotel-cocktails',
    title: 'Dress-to-the-Nines Hotel Lounge Drinks',
    description: 'Get dressed up like you are attending a gala just to sit in an upscale historic hotel bar sipping champagne and whispered secrets.',
    vibe: 'Glamorous & Flirty',
    emoji: '🥂',
    category: 'romantic',
  },
  {
    id: 'rom-drive-in-movie',
    title: 'Drive-In Movie Pillow Den',
    description: 'Back the car into a drive-in stall, pile the trunk with comforters and pillows, and watch a double feature under the open sky.',
    vibe: 'Retro Romance',
    emoji: '🚗',
    category: 'romantic',
  },
  {
    id: 'rom-botanical-garden',
    title: 'Botanical Conservatory & Greenhouse Stroll',
    description: 'Walk hand-in-hand through lush tropical glasshouses, smelling exotic orchids and snapping candid photos among vibrant leaves.',
    vibe: 'Serene & Picturesque',
    emoji: '🌸',
    category: 'romantic',
  },
  {
    id: 'rom-sunset-boat',
    title: 'Golden Hour Harbor or Ferry Cruise',
    description: 'Board a late afternoon scenic boat or harbor ferry, lean against the rail together, and feel the cool breeze at sunset.',
    vibe: 'Breezy & Unforgettable',
    emoji: '⛵',
    category: 'romantic',
  },
  {
    id: 'rom-love-letters',
    title: 'Wax-Sealed Love Letters & Coffee',
    description: 'Sit across from each other at a quiet cafe or sunlit nook and hand-write love letters to open on your next anniversary.',
    vibe: 'Timeless & Sentimental',
    emoji: '💌',
    category: 'romantic',
  },
  {
    id: 'rom-beach-fire',
    title: 'Beach Fire & Blanket Cuddle',
    description: 'Bundle up in warm hoodies, listen to the rhythmic ocean waves, and roast marshmallows over a small beach bonfire.',
    vibe: 'Pure Magic',
    emoji: '🌊',
    category: 'romantic',
    locationHint: 'Lakeshore / Coastal Beach',
  },
  {
    id: 'rom-rooftop-toast',
    title: 'Rooftop Starry Night Skyline Toast',
    description: 'Find a parking deck or rooftop lookout with panoramic skyline views, pop open bubbly, and toast to your journey together.',
    vibe: 'Elevated & Dreamy',
    emoji: '🌃',
    category: 'romantic',
  },
  {
    id: 'rom-ferris-wheel-kiss',
    title: 'Ferris Wheel Kiss at the Apex',
    description: 'Ride to the very top of an illuminated ferris wheel, look out across the carnival glow, and share a sweet high-altitude kiss.',
    vibe: 'Classic Cinema Romance',
    emoji: '🎡',
    category: 'romantic',
  },
  {
    id: 'rom-polaroid-keepsake-walk',
    title: 'Sunset Polaroid Keepsake Walk',
    description: 'Take a scenic walk with a Polaroid camera, taking one photo every 5 minutes as the golden hour turns into violet twilight.',
    vibe: 'Artistic & Tender',
    emoji: '📷',
    category: 'romantic',
  },
  {
    id: 'rom-aframe-cabin',
    title: 'Weekend Secluded A-Frame Cabin Escape',
    description: 'Book a cozy wooden cabin in the pines with a crackling stone hearth, zero notifications, and a steaming outdoor cedar hot tub.',
    vibe: 'Off-Grid Passion',
    emoji: '🏡',
    category: 'romantic',
    locationHint: 'Mountain / Woodland Cabin',
  },
  {
    id: 'rom-time-capsule',
    title: 'Couples 5-Year Time Capsule Box',
    description: 'Place current photos, written predictions, ticket stubs, and a bottle of wine into a wooden chest to lock away until 2031.',
    vibe: 'Enduring Love',
    emoji: '📦',
    category: 'romantic',
  },

  // ==========================================
  // --- 4. COZY AT HOME EXPERIENCES ---
  // ==========================================
  {
    id: 'cozy-bookstore-quest',
    title: 'Indie Bookstore & Corner Cafe Quest',
    description: 'Visit a charming independent bookstore, secretly pick out a paper book for each other, and read side-by-side over lattes.',
    vibe: 'Quiet & Intimate',
    emoji: '📚',
    category: 'cozy',
  },
  {
    id: 'cozy-blanket-fort',
    title: 'Epic Blanket Fort Movie Den',
    description: 'Use chairs, binder clips, fairy lights, and every blanket in the house to build a childhood-worthy movie fort.',
    vibe: 'Playfully Cozy',
    emoji: '⛺',
    category: 'cozy',
  },
  {
    id: 'cozy-spa-night',
    title: 'Couples Spa & Massage Sanctuary',
    description: 'Light eucalyptus candles, do gentle face sheet masks, soak feet in warm bath salts, and take turns giving long shoulder rubs.',
    vibe: 'Relaxation & Healing',
    emoji: '💆‍♀️',
    category: 'cozy',
  },
  {
    id: 'cozy-lego-set',
    title: 'Botanical Lego Set Build',
    description: 'Open a Lego Botanical flower bouquet or architectural set, put on a mellow lo-fi playlist, and piece it together brick-by-brick.',
    vibe: 'Mindful & Fun',
    emoji: '🧱',
    category: 'cozy',
  },
  {
    id: 'cozy-vinyl-listening',
    title: 'Vinyl Records & Ambient Lighting',
    description: 'Crank up a record player or vintage hi-fi playlist, turn off all screens, and listen to an entire album from start to finish.',
    vibe: 'Warm & Analog',
    emoji: '🎵',
    category: 'cozy',
  },
  {
    id: 'cozy-puzzle-tea',
    title: '1,000-Piece Puzzle & Spiced Chai',
    description: 'Brew hot chai lattes, dump a colorful scenic puzzle on the table, and race to sort out all the edge pieces.',
    vibe: 'Chill & Low Stress',
    emoji: '🧩',
    category: 'cozy',
  },
  {
    id: 'cozy-cake-bake',
    title: 'From-Scratch Cake Bake & Decorate',
    description: 'Bake a moist layer cake from scratch, mix food coloring, and take turns piping hilarious and sweet messages on top.',
    vibe: 'Sweet & Playful',
    emoji: '🎂',
    category: 'cozy',
  },
  {
    id: 'cozy-campfire-smores',
    title: 'Backyard Firepit & Guitar Melodies',
    description: 'Sit close by the glowing embers of a backyard firepit with blankets, sharing childhood stories and warm cider.',
    vibe: 'Warm & Rustic',
    emoji: '🔥',
    category: 'cozy',
  },
  {
    id: 'cozy-rainy-day-marathon',
    title: 'Rainy Day Flannel Pajama Binge',
    description: 'When rain lashes the windows, stay in soft flannel pajamas all day, brewing fresh coffee and finishing a whole TV season.',
    vibe: 'Pure Relaxation',
    emoji: '🌧️',
    category: 'cozy',
  },
  {
    id: 'cozy-cinnamon-rolls',
    title: 'Sunday Morning Warm Cinnamon Rolls',
    description: 'Roll out sweet yeasted dough with heavy brown sugar and butter swirls, baking until fluffy and drowning in cream cheese icing.',
    vibe: 'Sweet Aromas & Comfort',
    emoji: '🥐',
    category: 'cozy',
  },
  {
    id: 'cozy-vision-board',
    title: 'Couple’s Dream House Vision Board',
    description: 'Cut out architecture, cozy porches, dream travel spots, and couple goals to create a shared poster board for your future.',
    vibe: 'Inspiring & Bonding',
    emoji: '🏡',
    category: 'cozy',
  },
  {
    id: 'cozy-audiobook-firelight',
    title: 'Mystery Audiobook by Firelight',
    description: 'Turn off all screens and lights, light the fireplace or candles, and listen to a gripping mystery thriller audiobook together.',
    vibe: 'Atmospheric & Intimate',
    emoji: '📖',
    category: 'cozy',
  },
  {
    id: 'cozy-herb-garden',
    title: 'Windowsill Herb Garden Planting',
    description: 'Paint miniature terracotta pots together, fill them with rich soil, and plant sweet basil, mint, and thyme on the sunny sill.',
    vibe: 'Gentle & Nurturing',
    emoji: '🌿',
    category: 'cozy',
  },
  {
    id: 'cozy-home-videos',
    title: 'Childhood Baby Photos & Home Videos',
    description: 'Pull out dusty photo albums or childhood camcorder video clips, laughing uncontrollably and learning about each other’s early years.',
    vibe: 'Warm Heart & Nostalgia',
    emoji: '👶',
    category: 'cozy',
  },

  // ==========================================
  // --- 5. OUTDOOR ADVENTURE & GETAWAYS ---
  // ==========================================
  {
    id: 'adv-sunrise-coffee-hike',
    title: 'Sunrise Coffee Mountain Hike',
    description: 'Wake up while the stars are still out, hike with headlamps to a scenic peak, and sip steaming thermos coffee as the sun crests the ridge.',
    vibe: 'Invigorating & Awe-Inspiring',
    emoji: '🌄',
    category: 'adventure',
    locationHint: 'Trailhead Overlook',
  },
  {
    id: 'adv-coin-toss-road-trip',
    title: 'The Coin-Toss Road Trip',
    description: 'Hit the road with zero GPS destination. At every fork in the road, flip a coin (Heads = Right, Tails = Left) to find a quirky roadside stop.',
    vibe: 'Wildly Spontaneous',
    emoji: '🪙',
    category: 'adventure',
  },
  {
    id: 'adv-kayak-lake',
    title: 'Tandem Kayak or Paddleboard Float',
    description: 'Rent a tandem kayak or paddleboards on a calm glassy lake, exploring hidden coves and sunbathing on the water.',
    vibe: 'Refreshing & Active',
    emoji: '🛶',
    category: 'adventure',
    locationHint: 'Local Lake or River Basin',
  },
  {
    id: 'adv-apple-orchard',
    title: 'Autumn Apple Orchard & Cider Mill',
    description: 'Fill a wicker basket with crisp Honeycrisp apples, wander the rows hand-in-hand, and eat warm cinnamon sugar cider donuts.',
    vibe: 'Crisp & Wholesome',
    emoji: '🍎',
    category: 'adventure',
  },
  {
    id: 'adv-ice-skating',
    title: 'Winter Ice Skating Hand-in-Hand',
    description: 'Lace up skates at an outdoor rink under string lights, glide (or catch each other wobbling!), and warm up with peppermint mochas.',
    vibe: 'Classic Winter Romance',
    emoji: '⛸️',
    category: 'adventure',
  },
  {
    id: 'adv-night-drive',
    title: 'Midnight Country Road Scenic Drive',
    description: 'Roll the windows down on a warm night, let the fresh country air in, and listen to nostalgia playlists through winding tree tunnels.',
    vibe: 'Free & Dreamy',
    emoji: '🌌',
    category: 'adventure',
  },
  {
    id: 'adv-aquarium-tunnel',
    title: 'Aquarium Walk Beneath the Ocean',
    description: 'Walk through glowing blue glass tunnels as gentle rays, sea turtles, and sharks glide quietly right overhead.',
    vibe: 'Magical & Immersive',
    emoji: '🐠',
    category: 'adventure',
  },
  {
    id: 'adv-scenic-overlook-golden-hour',
    title: 'Golden Hour Scenic Lookout Chill',
    description: 'Drive up to the highest vantage point in the county, pop the tailgate, and sit side-by-side as the city lights begin to flicker on.',
    vibe: 'Calm & Scenic',
    emoji: '🔭',
    category: 'adventure',
  },
  {
    id: 'adv-waterfall-gorge',
    title: 'Waterfall Gorge Trail & Mist Walk',
    description: 'Hike deep into a roaring shale gorge, feeling the cool water spray across stone bridges and taking unforgettable selfies by cascades.',
    vibe: 'Epic Nature',
    emoji: '💦',
    category: 'adventure',
    locationHint: 'State Park Gorge',
  },
  {
    id: 'adv-ebike-river',
    title: 'Electric Bike Riverfront Trail Cruise',
    description: 'Rent zippy e-bikes and cruise 15 miles along scenic riverside paved paths, stopping for gelato and scenic river photos.',
    vibe: 'Breezy & Effortless',
    emoji: '🚲',
    category: 'adventure',
  },
  {
    id: 'adv-berry-picking',
    title: 'Wild Berry Picking in the Sun',
    description: 'Wander sunny hillside berry patches picking sweet blueberries or blackberries to bake into a fresh evening cobbler.',
    vibe: 'Sunny & Sweet',
    emoji: '🫐',
    category: 'adventure',
  },
  {
    id: 'adv-lighthouse-dusk',
    title: 'Historic Coastal Lighthouse at Dusk',
    description: 'Climb the spiral iron stairs of a historic lighthouse or watch its powerful revolving beam sweep across dark ocean waters.',
    vibe: 'Timeless & Dramatic',
    emoji: '🗼',
    category: 'adventure',
    locationHint: 'Coast / Lakeside Pier',
  },
  {
    id: 'adv-fall-chairlift',
    title: 'Fall Foliage Mountain Chairlift Ride',
    description: 'Ride an open ski chairlift to a high summit peak in October to gaze out over an endless patchwork of blazing crimson and gold leaves.',
    vibe: 'Golden Horizons',
    emoji: '🍁',
    category: 'adventure',
  },
  {
    id: 'adv-hammock-woods',
    title: 'Double Hammock Cuddle in the Pines',
    description: 'String a wide double hammock between two tall pines in a quiet state park, wrap up in a quilt, and nap to the sound of wind in the needles.',
    vibe: 'Peaceful & Restorative',
    emoji: '🌲',
    category: 'adventure',
  },
  {
    id: 'adv-hot-air-balloon',
    title: 'Sunrise Hot Air Balloon Flight',
    description: 'Drift high above patchwork fields and misty valleys at dawn, watching the world awaken in complete peaceful silence.',
    vibe: 'Once in a Lifetime',
    emoji: '🎈',
    category: 'adventure',
  },

  // ==========================================
  // --- 6. PLAYFUL & HIGH-ENERGY FUN ---
  // ==========================================
  {
    id: 'play-photo-safari',
    title: 'Disposable Camera Photo Safari',
    description: 'Grab a disposable camera or Polaroid, head to a cool downtown neighborhood, and take silly, candid photos of each other.',
    vibe: 'Nostalgic & Authentic',
    emoji: '📸',
    category: 'playful',
  },
  {
    id: 'play-thrift-challenge',
    title: 'Thrift Store Outfit Styling Challenge',
    description: 'Give each other a $15 budget at Goodwill or a vintage shop to pick out the most fabulous or ridiculous outfit for each other to wear.',
    vibe: 'Laugh-Out-Loud',
    emoji: '👗',
    category: 'playful',
  },
  {
    id: 'play-arcade-skeeball',
    title: 'Arcade & Skee-Ball Championship',
    description: 'Battle each other at air hockey, racing games, and basketball hoops, pooling all your tickets together for silly rings and candy.',
    vibe: 'Energetic & Youthful',
    emoji: '🕹️',
    category: 'playful',
  },
  {
    id: 'play-mini-golf',
    title: 'Mini-Golf Championship Stakes',
    description: 'Play 18 holes of putt-putt mini golf. Add friendly stakes: winner gets a massage, loser buys the winner their dream ice cream!',
    vibe: 'Flirty Competition',
    emoji: '⛳',
    category: 'playful',
  },
  {
    id: 'play-pottery-clay',
    title: 'Air-Dry Clay Sculpting Night',
    description: 'Crack open some air-dry modeling clay and make trinket dishes or funny sculptures of each other to bake and paint.',
    vibe: 'Creative & Messy',
    emoji: '🏺',
    category: 'playful',
  },
  {
    id: 'play-board-games',
    title: 'Two-Player Board Game Showdown',
    description: 'Play 3 rounds of Scrabble, Codenames Duet, or card games with fun custom bets on who can win the tiebreaker.',
    vibe: 'Cozy Competition',
    emoji: '🃏',
    category: 'playful',
  },
  {
    id: 'play-paint-blind',
    title: 'Paint Portraits of Each Other (No Peeking!)',
    description: 'Set up two small canvases and paints. Paint a portrait of each other and count down 3-2-1 for the hilarious big reveal!',
    vibe: 'Uncontrollable Giggles',
    emoji: '🎨',
    category: 'playful',
  },
  {
    id: 'play-comedy-club',
    title: 'Live Comedy Club & Late-Night Bites',
    description: 'Get front-row or balcony tickets at a local comedy cellar, laugh until your cheeks hurt, and grab diner fries afterwards.',
    vibe: 'High Spirits & Laughs',
    emoji: '🎭',
    category: 'playful',
  },
  {
    id: 'play-target-swap',
    title: 'Target $10 Mystery Gift Swap',
    description: 'Set a 15-minute timer and a $10 limit to buy 3 items: their favorite snack, something that reminds you of them, and something funny.',
    vibe: 'Thoughtful & Silly',
    emoji: '🎁',
    category: 'playful',
  },
  {
    id: 'play-bowling-night',
    title: 'Retro Bowling & Milkshakes',
    description: 'Slip on goofy bowling shoes, cheer every strike (and spare!), and split a basket of curly fries and thick diner shakes.',
    vibe: 'Classic Good Times',
    emoji: '🎳',
    category: 'playful',
  },
  {
    id: 'play-blind-taste-test',
    title: 'Blindfold Taste-Test Challenge',
    description: 'Blindfold each other and feed each other mystery snack bites (sweet, savory, sour, crunchy) to see who can identify the most!',
    vibe: 'Sensory & Playful',
    emoji: '🙈',
    category: 'playful',
  },
  {
    id: 'play-roller-skating',
    title: 'Roller Skating Rink Disco Night',
    description: 'Lace up quad roller skates, skate under mirror balls to funky retro anthems, and hold hands around the tight turns.',
    vibe: 'Retro Energetic',
    emoji: '🛼',
    category: 'playful',
  },
  {
    id: 'play-gokart-racing',
    title: 'High-Speed Go-Kart Grand Prix',
    description: 'Strap into fast electric go-karts, zoom around hairpin turns, and race wheel-to-wheel for the championship trophy.',
    vibe: 'Adrenaline & Speed',
    emoji: '🏎️',
    category: 'playful',
  },
  {
    id: 'play-laser-tag',
    title: 'Laser Tag Duo: Bonnie & Clyde Mode',
    description: 'Team up back-to-back in a multi-level glowing laser tag arena, dodging lasers and racking up high scores together.',
    vibe: 'Action-Packed & Fun',
    emoji: '🔫',
    category: 'playful',
  },
  {
    id: 'play-escape-room',
    title: 'Escape Room 60-Minute Mystery',
    description: 'Test your puzzle-solving teamwork inside an immersive escape room, deciphering ancient codes and hidden locks to beat the clock.',
    vibe: 'Brains & Teamwork',
    emoji: '🔐',
    category: 'playful',
  },
  {
    id: 'play-trampoline-park',
    title: 'Trampoline Park & Foam Pit Diving',
    description: 'Bounce across floor-to-wall trampolines, dive into giant foam cube pits, and laugh like carefree 10-year-olds.',
    vibe: 'Carefree & Exhausting',
    emoji: '🤸',
    category: 'playful',
  },
  {
    id: 'play-zoo-behind-scenes',
    title: 'Zoo or Safari Feeding Adventure',
    description: 'Hand-feed giraffes sweet lettuce, watch sea otters hold hands, and marvel at cute penguins diving for fish.',
    vibe: 'Adorable & Animal Fun',
    emoji: '🦒',
    category: 'playful',
  },
  {
    id: 'play-water-balloon-fight',
    title: 'Backyard Water Balloon Showdown',
    description: 'Fill 100 colorful water balloons on a sunny afternoon and run around the backyard in an all-out splash battle.',
    vibe: 'Summer Hilarity',
    emoji: '🎈',
    category: 'playful',
  },
  {
    id: 'play-pub-trivia',
    title: 'Pub Trivia Night & Craft Brews',
    description: 'Pick an outrageous couple team name, grab a flight of craft beers and hot nachos, and test your knowledge against the locals.',
    vibe: 'Social & Competitive',
    emoji: '🧠',
    category: 'playful',
  },
];

export const DateRoulette: React.FC<DateRouletteProps> = ({
  memories,
  onSelectMemory,
  coupleName,
  onAddBucketItem,
  isUnlocked = false,
  onOpenUnlockModal,
}) => {
  const [mode, setMode] = useState<'reminisce' | 'ideas'>('ideas');
  const [selectedCategory, setSelectedCategory] = useState<IdeaCategory>('all');
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(memories[0] || null);
  const [selectedIdea, setSelectedIdea] = useState<DateIdea>(DATE_IDEAS[0]);
  const [savedToBucket, setSavedToBucket] = useState(false);

  // Filter ideas based on selected category
  const filteredIdeas = useMemo(() => {
    if (selectedCategory === 'all') return DATE_IDEAS;
    return DATE_IDEAS.filter((i) => i.category === selectedCategory);
  }, [selectedCategory]);

  const handleSelectCategory = (cat: IdeaCategory) => {
    setSelectedCategory(cat);
    setSavedToBucket(false);
    const pool = cat === 'all' ? DATE_IDEAS : DATE_IDEAS.filter((i) => i.category === cat);
    if (pool.length > 0) {
      setSelectedIdea(pool[Math.floor(Math.random() * pool.length)]);
    }
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setSavedToBucket(false);

    let counter = 0;
    const interval = setInterval(() => {
      counter++;
      if (mode === 'reminisce') {
        if (memories.length > 0) {
          const randMem = memories[Math.floor(Math.random() * memories.length)];
          setSelectedMemory(randMem);
        }
      } else {
        const pool = filteredIdeas.length > 0 ? filteredIdeas : DATE_IDEAS;
        const randIdea = pool[Math.floor(Math.random() * pool.length)];
        setSelectedIdea(randIdea);
      }

      if (counter >= 12) {
        clearInterval(interval);
        setIsSpinning(false);
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#f43f5e', '#fb7185', '#fde047', '#34d399', '#ec4899'],
        });
      }
    }, 80);
  };

  const handleSaveToBucketList = () => {
    if (!isUnlocked) {
      if (onOpenUnlockModal) onOpenUnlockModal();
      return;
    }
    if (!onAddBucketItem) return;

    onAddBucketItem({
      title: selectedIdea.title,
      location: selectedIdea.locationHint || `${coupleName}'s Date Night`,
      category: selectedIdea.category === 'food' 
        ? 'Restaurant' 
        : selectedIdea.category === 'adventure' 
          ? 'Road Trip' 
          : 'Romantic Getaway',
      status: 'wishlist',
      lat: 42.0,
      lng: -77.0,
      special: selectedIdea.description,
      coupleTip: `Vibe: ${selectedIdea.vibe}. A fun date night idea rolled from the Date Roulette!`,
      rating: 5,
    });

    setSavedToBucket(true);
    confetti({
      particleCount: 45,
      spread: 55,
      origin: { y: 0.7 },
      colors: ['#f43f5e', '#10b981', '#ec4899'],
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Title Header */}
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold mb-2 shadow-2xs">
          <Dices className="w-3.5 h-3.5" />
          <span>Date Night Roulette</span>
          <span className="bg-rose-200/80 text-rose-900 px-1.5 py-0.2 rounded-full text-[10px]">
            {DATE_IDEAS.length} Ideas 🎲
          </span>
        </div>
        <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-900 tracking-tight">
          Can't Decide What to Do?
        </h2>
        <p className="font-handwriting text-stone-600 text-lg sm:text-2xl mt-1">
          Spin the wheel for your next spontaneous date or relive a sweet memory together!
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex justify-center">
        <div className="bg-stone-200/70 p-1 rounded-2xl flex items-center gap-1 shadow-inner">
          <button
            onClick={() => {
              setMode('ideas');
              setSavedToBucket(false);
            }}
            className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              mode === 'ideas'
                ? 'bg-white text-rose-600 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            🎲 Next Date Idea Generator ({DATE_IDEAS.length})
          </button>
          <button
            onClick={() => {
              setMode('reminisce');
              setSavedToBucket(false);
            }}
            className={`px-3.5 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              mode === 'reminisce'
                ? 'bg-white text-rose-600 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            📸 Relive a Random Memory ({memories.length})
          </button>
        </div>
      </div>

      {/* Category Pills (Only in ideas mode) */}
      {mode === 'ideas' && (
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORY_TABS.map((tab) => {
            const count = tab.value === 'all' 
              ? DATE_IDEAS.length 
              : DATE_IDEAS.filter((i) => i.category === tab.value).length;
            const isSelected = selectedCategory === tab.value;
            const isSpicy = tab.value === 'spicy';
            return (
              <button
                key={tab.value}
                onClick={() => handleSelectCategory(tab.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1 shrink-0 ${
                  isSelected
                    ? isSpicy
                      ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-xs'
                      : 'bg-rose-500 text-white shadow-xs'
                    : isSpicy
                      ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 shadow-2xs'
                      : 'bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 shadow-2xs'
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected 
                    ? 'bg-white/20 text-white' 
                    : isSpicy 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-stone-100 text-stone-500'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* The Result Card */}
      <div className="relative bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-10 border border-stone-200/90 shadow-xl overflow-hidden text-center max-w-xl mx-auto transition-all">
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-rose-200/40 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-amber-200/40 rounded-full blur-2xl pointer-events-none" />

        {mode === 'ideas' ? (
          <div className="animate-in fade-in duration-300">
            <div className="text-5xl sm:text-6xl mb-4 transform transition-transform hover:scale-110 inline-block drop-shadow-sm">
              {selectedIdea.emoji}
            </div>
            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border mb-3 shadow-2xs ${
                selectedIdea.category === 'spicy'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>
                {selectedIdea.vibe}
              </span>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mb-2 leading-tight">
              {selectedIdea.title}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-md mx-auto">
              {selectedIdea.description}
            </p>

            {/* Quick Action: Save To Bucket List */}
            {onAddBucketItem && (
              <div className="mt-5 flex justify-center">
                {savedToBucket ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-full text-xs font-bold shadow-2xs animate-in zoom-in-95">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Added to Your Bucket List! 🎉</span>
                  </span>
                ) : (
                  <button
                    onClick={handleSaveToBucketList}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-50 hover:bg-rose-50 text-stone-700 hover:text-rose-700 border border-stone-200 hover:border-rose-300 rounded-full text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
                    title="Save this date idea directly to your Bucket List wishlist"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-rose-500" />
                    <span>Save to Bucket List</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : selectedMemory ? (
          <div className="animate-in fade-in duration-300">
            <div className="relative w-48 h-48 mx-auto rounded-2xl overflow-hidden shadow-lg border-4 border-white mb-4 bg-black">
              {(() => {
                const first = selectedMemory.photos[0];
                const isVideo = isVideoMedia(first?.url, first?.mediaType);
                const embed = first?.url ? getVideoEmbedDetails(first.url) : null;
                const src = embed?.thumbnail || formatImageUrl(first?.url || 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38');
                if (isVideo && !embed?.thumbnail) {
                  return (
                    <video
                      src={formatImageUrl(first?.url || '')}
                      className="w-full h-full object-cover"
                      muted
                      loop
                      playsInline
                      autoPlay
                    />
                  );
                }
                return (
                  <img
                    src={src}
                    alt={selectedMemory.title}
                    className="w-full h-full object-cover"
                  />
                );
              })()}
              <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                {selectedMemory.date}
              </div>
            </div>
            <h3 className="font-serif text-2xl font-bold text-stone-900 mb-1">
              {selectedMemory.title}
            </h3>
            <p className="text-xs text-rose-600 font-medium flex items-center justify-center gap-1 mb-2">
              <MapPin className="w-3.5 h-3.5" />
              <span>{selectedMemory.location.name}</span>
            </p>
            <p className="font-handwriting text-lg text-stone-700 max-w-md mx-auto line-clamp-2">
              "{selectedMemory.note}"
            </p>
            <div className="mt-4">
              <button
                onClick={() => onSelectMemory(selectedMemory)}
                className="text-xs text-rose-600 hover:text-rose-800 font-bold underline cursor-pointer"
              >
                View on Corkboard →
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-stone-500">No memories logged yet!</p>
        )}

        {/* Spin Button */}
        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={handleSpin}
            disabled={isSpinning}
            className={`inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-bold text-white shadow-md transition-all cursor-pointer active:scale-95 ${
              selectedCategory === 'spicy'
                ? 'bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 hover:from-red-700 hover:via-rose-700 hover:to-pink-700 shadow-rose-300'
                : 'bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 hover:from-rose-600 hover:via-pink-600 hover:to-amber-600 shadow-rose-200'
            } ${isSpinning ? 'opacity-80' : ''}`}
          >
            <RefreshCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
            <span>{isSpinning ? 'Rolling the dice...' : selectedCategory === 'spicy' ? 'Roll Another Spicy Idea! 🔥' : 'Roll Another Idea! 🎲'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};