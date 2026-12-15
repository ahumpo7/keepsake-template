import type { RecipeCard } from '../types';

export const INITIAL_RECIPES: RecipeCard[] = [
  {
    id: 'recipe-sample-pasta',
    title: 'Creamy Garlic Parmesan Pasta',
    category: 'dinner',
    servings: '2 servings',
    cookTime: '25 mins',
    rating: 5,
    partnerRatings: {
      'Partner 1': 5,
      'Partner 2': 5,
    },
    comments: [
      {
        id: 'comment-sample-1',
        author: 'Partner 1',
        text: 'Super cozy date night dinner — extra garlic bread next time!',
        rating: 5,
        tag: '🍷 Date Night',
        createdAt: Date.now() - 86400000 * 7,
      },
    ],
    imageUrl: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1000&q=80',
    notes: 'Save a splash of pasta water to make the sauce extra silky!',
    sharedBy: 'Both',
    shoppingList: [
      { id: 'ing-1', text: '8 oz fettuccine or rigatoni', checked: false },
      { id: 'ing-2', text: '2 tbsp butter', checked: false },
      { id: 'ing-3', text: '4 cloves garlic, minced', checked: false },
      { id: 'ing-4', text: '1 cup heavy cream', checked: false },
      { id: 'ing-5', text: '¾ cup freshly grated Parmesan', checked: false },
      { id: 'ing-6', text: 'Fresh parsley & black pepper', checked: false },
    ],
    steps: [
      { id: 'st-1', stepNumber: 1, instruction: 'Boil pasta in salted water until al dente; reserve ½ cup pasta water.' },
      { id: 'st-2', stepNumber: 2, instruction: 'Sauté minced garlic in butter over medium-low heat for 1 minute until fragrant.' },
      { id: 'st-3', stepNumber: 3, instruction: 'Pour in heavy cream and simmer 3 minutes, then whisk in Parmesan until melted.' },
      { id: 'st-4', stepNumber: 4, instruction: 'Toss pasta in the sauce with a splash of pasta water and top with parsley.' },
    ],
    cookedCount: 1,
    favorite: true,
    createdAt: Date.now() - 86400000 * 14,
  },
];
