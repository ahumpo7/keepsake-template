import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  Plus, 
  Search, 
  Heart, 
  Clock, 
  Users, 
  ChefHat, 
  Utensils, 
  ExternalLink, 
  Sparkles, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Circle, 
  Copy, 
  Maximize2, 
  X, 
  Video, 
  Flame, 
  Timer, 
  Check,
  ChevronDown,
  Upload,
  FileImage,
  Wand2,
  Loader2,
  FileText,
  Star,
  MessageCircle,
  Send,
  ImagePlus,
  ShoppingCart
} from 'lucide-react';
import type { RecipeCard, RecipeCategory, RecipeIngredient, RecipeStep, CoupleSettings, RecipeComment } from '../types';
import { INITIAL_RECIPES } from '../data/initialRecipes';
import { initialSettings } from '../data/initialMemories';
import { formatImageUrl, getVideoEmbedDetails } from '../utils/imageUrl';
import { uploadImage } from '../services/storageService';
import { fetchCloudRecipes, syncAllRecipesToCloud } from '../services/cloudSync';
import { 
  extractRecipeFromImage, 
  extractRecipeFromUrl, 
  parseRecipeText 
} from '../utils/recipeExtractor';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

interface RecipeBoxProps {
  isUnlocked?: boolean;
  partner1?: string;
  partner2?: string;
  settings?: CoupleSettings;
  onOpenUnlockModal?: () => void;
}

export const RecipeBox: React.FC<RecipeBoxProps> = ({
  isUnlocked = false,
  partner1 = 'Partner 1',
  partner2 = 'Partner 2',
  settings,
  onOpenUnlockModal,
}) => {
  // Load recipes from localStorage or fallback to INITIAL_RECIPES
  const [recipes, setRecipes] = useState<RecipeCard[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pom_recipes');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Seed partnerRatings and comments if missing from older saved cards
            return parsed.map((p: any) => {
              const initMatch = INITIAL_RECIPES.find((i) => i.id === p.id);
              return {
                ...p,
                partnerRatings: p.partnerRatings || initMatch?.partnerRatings || {},
                comments: p.comments && p.comments.length > 0 ? p.comments : (initMatch?.comments || []),
              };
            });
          }
        } catch (e) {
          console.error('Failed to parse recipes from localStorage', e);
        }
      }
    }
    return INITIAL_RECIPES;
  });

  // Fetch from cloud on mount if connected
  useEffect(() => {
    fetchCloudRecipes(settings).then((cloudRecipes) => {
      if (cloudRecipes && cloudRecipes.length > 0) {
        setRecipes(cloudRecipes);
      }
    });
  }, [settings]);

  // Save to localStorage & cloud whenever recipes change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('pom_recipes', JSON.stringify(recipes));
      } catch (err) {
        console.warn('localStorage quota reached for recipes; relying on cloud sync:', err);
      }
    }
    syncAllRecipesToCloud(recipes, settings);
  }, [recipes, settings]);

  // Card compact / expansion state: only show shopping list & steps when clicked
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});

  const toggleCardExpansion = (id: string) => {
    setExpandedCardIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Tasting notes / comments section toggle state
  const [openCommentsCardIds, setOpenCommentsCardIds] = useState<Record<string, boolean>>({});

  const toggleComments = (id: string) => {
    setOpenCommentsCardIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Active Rater Persona (defaults to localStorage or partner1)
  const [activeRater, setActiveRater] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pom_recipe_active_rater');
      if (saved && (saved === partner1 || saved === partner2)) {
        return saved;
      }
    }
    return partner1;
  });

  const handleSetActiveRater = (rater: string) => {
    setActiveRater(rater);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pom_recipe_active_rater', rater);
    }
  };

  // Modals & Active Viewers
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<RecipeCard | null>(null);
  const [activeImageCard, setActiveImageCard] = useState<string | null>(null);
  const [activeCookModeRecipe, setActiveCookModeRecipe] = useState<RecipeCard | null>(null);
  const [activeCookStepIdx, setActiveCookStepIdx] = useState(0);
  const [activeTimerSeconds, setActiveTimerSeconds] = useState<number | null>(null);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [copiedRecipeId, setCopiedRecipeId] = useState<string | null>(null);
  const [mealPlanRecipeIds, setMealPlanRecipeIds] = useState<string[]>([]);
  const [isGroceryMergeOpen, setIsGroceryMergeOpen] = useState(false);
  const [copiedMergedGrocery, setCopiedMergedGrocery] = useState(false);

  const toggleMealPlanRecipe = (id: string) => {
    setMealPlanRecipeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const mealPlanRecipes = recipes.filter((r) => mealPlanRecipeIds.includes(r.id));
  const totalMealPlanIngredients = mealPlanRecipes.reduce(
    (sum, r) => sum + r.shoppingList.filter((i) => !i.checked).length,
    0
  );

  const handleCopyMergedGroceryList = () => {
    if (mealPlanRecipes.length === 0) return;
    const sections = mealPlanRecipes.map((r) => {
      const unchecked = r.shoppingList.filter((i) => !i.checked);
      const lines = (unchecked.length > 0 ? unchecked : r.shoppingList).map(
        (i) => `${i.checked ? '✅' : '▫️'} ${i.text}`
      );
      return `🍳 ${r.title}:\n${lines.join('\n')}`;
    });
    const fullText = `🛒 Combined Grocery List (${mealPlanRecipes.length} Recipes):\n\n${sections.join('\n\n')}`;
    navigator.clipboard.writeText(fullText);
    setCopiedMergedGrocery(true);
    setTimeout(() => setCopiedMergedGrocery(false), 2500);
  };

  // Active kitchen timer effect
  useEffect(() => {
    let interval: any;
    if (isTimerRunning && activeTimerSeconds !== null && activeTimerSeconds > 0) {
      interval = setInterval(() => {
        setActiveTimerSeconds((prev) => {
          if (prev === null || prev <= 1) {
            setIsTimerRunning(false);
            // Play gentle bell sound using Web Audio API
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
              gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.5);
              osc.start();
              osc.stop(audioCtx.currentTime + 1.5);
            } catch {}
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, activeTimerSeconds]);

  // Filter recipes
  const filteredRecipes = recipes.filter((recipe) => {
    if (favoritesOnly && !recipe.favorite) return false;
    if (selectedCategory !== 'all' && recipe.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = recipe.title.toLowerCase().includes(q);
      const matchIng = recipe.shoppingList.some((i) => i.text.toLowerCase().includes(q));
      const matchNotes = recipe.notes?.toLowerCase().includes(q);
      return matchTitle || matchIng || matchNotes;
    }
    return true;
  });

  // Toggle ingredient checked in shopping list
  const handleToggleIngredient = (recipeId: string, ingredientId: string) => {
    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id !== recipeId) return r;
        return {
          ...r,
          shoppingList: r.shoppingList.map((item) =>
            item.id === ingredientId ? { ...item, checked: !item.checked } : item
          ),
        };
      })
    );
  };

  // Toggle recipe favorite
  const handleToggleFavorite = (recipeId: string) => {
    setRecipes((prev) =>
      prev.map((r) => (r.id === recipeId ? { ...r, favorite: !r.favorite } : r))
    );
  };

  // Increment cooked together count
  const handleIncrementCooked = (recipe: RecipeCard) => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#f43f5e', '#fb7185', '#fda4af', '#fde047'],
    });

    setRecipes((prev) =>
      prev.map((r) =>
        r.id === recipe.id ? { ...r, cookedCount: (r.cookedCount || 0) + 1 } : r
      )
    );
  };

  // Copy shopping list to clipboard
  const handleCopyShoppingList = (recipe: RecipeCard) => {
    const lines = [
      `🛒 Shopping List for ${recipe.title} (${recipe.servings || '2 servings'}):`,
      ...recipe.shoppingList.map(
        (i) => `${i.checked ? '✅' : '▫️'} ${i.text}`
      ),
    ].join('\n');

    navigator.clipboard.writeText(lines);
    setCopiedRecipeId(recipe.id);
    setTimeout(() => setCopiedRecipeId(null), 2500);
  };

  // Delete recipe
  const handleDeleteRecipe = (id: string) => {
    if (!isUnlocked) {
      onOpenUnlockModal?.();
      return;
    }
    if (window.confirm('Are you sure you want to delete this recipe card?')) {
      setRecipes((prev) => prev.filter((r) => r.id !== id));
    }
  };

  // Save new or edited recipe
  const handleSaveRecipe = (recipe: RecipeCard) => {
    setRecipes((prev) => {
      const exists = prev.some((r) => r.id === recipe.id);
      if (exists) {
        return prev.map((r) => (r.id === recipe.id ? recipe : r));
      }
      return [recipe, ...prev];
    });
    setIsAddModalOpen(false);
    setEditingRecipe(null);
  };

  // Quick 1-5 Star Rating for a recipe (with celebratory confetti!)
  const handleRateRecipe = (recipeId: string, ratingValue: number, raterName?: string) => {
    confetti({
      particleCount: 30,
      spread: 50,
      origin: { y: 0.65 },
      colors: ['#fbbf24', '#f59e0b', '#f43f5e', '#ec4899'],
    });

    const who = raterName || activeRater || partner1;

    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id !== recipeId) return r;
        const updatedPartnerRatings = {
          ...(r.partnerRatings || {}),
          [who]: ratingValue,
        };
        const scores = Object.values(updatedPartnerRatings);
        const avg = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : ratingValue;

        return {
          ...r,
          rating: avg,
          partnerRatings: updatedPartnerRatings,
        };
      })
    );
  };

  // Add Tasting Note / Comment
  const handleAddComment = (recipeId: string, commentData: Omit<RecipeComment, 'id' | 'createdAt'>) => {
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#f43f5e', '#fb7185', '#fbbf24', '#34d399'],
    });

    const newComment: RecipeComment = {
      ...commentData,
      id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };

    setRecipes((prev) =>
      prev.map((r) => {
        if (r.id !== recipeId) return r;
        const comments = [newComment, ...(r.comments || [])];

        // Also update partner ratings if a star score was included with the tasting note
        let updatedPartnerRatings = { ...(r.partnerRatings || {}) };
        let newRating = r.rating;
        if (newComment.rating) {
          if (newComment.author === 'Both') {
            updatedPartnerRatings[partner1] = newComment.rating;
            updatedPartnerRatings[partner2] = newComment.rating;
          } else {
            updatedPartnerRatings[newComment.author] = newComment.rating;
          }
          const scores = Object.values(updatedPartnerRatings);
          newRating = scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : newComment.rating;
        }

        return {
          ...r,
          rating: newRating,
          partnerRatings: updatedPartnerRatings,
          comments,
        };
      })
    );
  };

  // Delete Tasting Note / Comment
  const handleDeleteComment = (recipeId: string, commentId: string) => {
    if (window.confirm('Delete this tasting note?')) {
      setRecipes((prev) =>
        prev.map((r) => {
          if (r.id !== recipeId) return r;
          return {
            ...r,
            comments: (r.comments || []).filter((c) => c.id !== commentId),
          };
        })
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold shadow-2xs">
              <ChefHat className="w-3.5 h-3.5 text-rose-600" />
              <span>{partner1} &amp; {partner2}'s Kitchen</span>
            </span>
            <span className="text-xs bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full">
              {recipes.length} Recipe Cards
            </span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Our Date Night Cookbook 🍳
          </h1>
          <p className="text-stone-600 text-xs sm:text-sm mt-0.5 max-w-xl">
            Our favorite dishes to cook together, handwritten recipe cards, video reels, and auto-extracted grocery lists.
          </p>
        </div>

        {/* Action Controls & Rating As Switcher */}
        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          {/* Active Rater Switcher (Stephanie vs Andrew) */}
          <div className="inline-flex items-center gap-1 bg-white/95 border border-stone-200/90 p-1 rounded-full shadow-2xs">
            <span className="text-[10px] font-bold text-stone-500 pl-2 pr-0.5">Rating as:</span>
            <button
              type="button"
              onClick={() => handleSetActiveRater(partner1)}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeRater === partner1
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
              }`}
              title={`Rate dishes as ${partner1}`}
            >
              <span>👩‍🦰</span>
              <span>{partner1}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetActiveRater(partner2)}
              className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                activeRater === partner2
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
              }`}
              title={`Rate dishes as ${partner2}`}
            >
              <span>👨‍🍳</span>
              <span>{partner2}</span>
            </button>
          </div>

          {isUnlocked ? (
            <button
              onClick={() => {
                setEditingRecipe(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs sm:text-sm font-bold rounded-full shadow-md shadow-rose-200 transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Recipe Card</span>
            </button>
          ) : (
            <button
              onClick={onOpenUnlockModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-bold rounded-full shadow-xs transition-all cursor-pointer"
            >
              <span>Unlock to Add Recipes</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="bg-white/95 backdrop-blur-md p-3 sm:p-3.5 rounded-2xl border border-stone-200/90 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-6">
        {/* Search Input */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recipes or ingredients (ribeye, provolone, pasta)..."
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 text-stone-900 font-medium"
            />
          </div>

          <button
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            className={`p-1.5 sm:p-2 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 shrink-0 cursor-pointer ${
              favoritesOnly
                ? 'bg-rose-50 border-rose-300 text-rose-600'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
            }`}
            title="Filter by Favorites"
          >
            <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
            <span className="hidden sm:inline">Favorites</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'All Dishes' },
            { id: 'dinner', label: '🍝 Dinners' },
            { id: 'dessert', label: '🍰 Sweets' },
            { id: 'cocktail', label: '🍸 Cocktails' },
            { id: 'snack', label: '🥪 Snacks' },
            { id: 'brunch', label: '🥞 Brunch' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id as RecipeCategory)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Combined Meal Plan Grocery Bar */}
      {mealPlanRecipes.length > 0 && (
        <div className="mb-5 p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50 border border-amber-300/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-stone-900">
                Meal Plan Grocery Merge ({mealPlanRecipes.length} {mealPlanRecipes.length === 1 ? 'dish' : 'dishes'} • {totalMealPlanIngredients} items left)
              </div>
              <div className="text-[11px] text-stone-600 truncate">
                {mealPlanRecipes.map((r) => r.title).join(' + ')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsGroceryMergeOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              View Combined List
            </button>
            <button
              type="button"
              onClick={handleCopyMergedGroceryList}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
            >
              {copiedMergedGrocery ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy All</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMealPlanRecipeIds([])}
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-white/70 transition-colors cursor-pointer"
              title="Clear meal plan selection"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Recipe Cards Grid (Compact & Click to Expand) */}
      {filteredRecipes.length === 0 ? (
        <div className="text-center py-12 bg-white/60 rounded-3xl border border-stone-200 p-8 max-w-md mx-auto">
          <ChefHat className="w-12 h-12 text-stone-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-stone-800">No recipe cards found</h3>
          <p className="text-xs text-stone-500 mt-1">
            Try adjusting your search or add a new recipe card from your phone or web links!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {filteredRecipes.map((recipe) => {
            const videoEmbed = recipe.videoUrl ? getVideoEmbedDetails(recipe.videoUrl) : null;
            const isExpanded = Boolean(expandedCardIds[recipe.id]);

            // Check if there are entered items to show
            const hasIngredients = Boolean(recipe.shoppingList && recipe.shoppingList.length > 0);
            const hasSteps = Boolean(recipe.steps && recipe.steps.length > 0);
            const hasDetails = hasIngredients || hasSteps;

            return (
              <div
                key={recipe.id}
                className="bg-[#fdfcf9] border-2 border-stone-200/90 rounded-3xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-all relative overflow-hidden flex flex-col justify-between"
              >
                {/* Washi Tape Decor */}
                <div className="washi-tape washi-rose -top-3.5 left-1/2 -translate-x-1/2 rotate-[-1deg] scale-90" />

                <div>
                  {/* Top Header: Title, Category & Actions */}
                  <div className="flex items-start justify-between gap-2.5 mb-2.5">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          {recipe.category}
                        </span>
                        {recipe.servings && (
                          <span className="text-[10px] font-bold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Users className="w-2.5 h-2.5 text-stone-400" />
                            <span>{recipe.servings}</span>
                          </span>
                        )}
                        {recipe.cookTime && (
                          <span className="text-[10px] font-bold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5 text-stone-400" />
                            <span>{recipe.cookTime}</span>
                          </span>
                        )}
                        {recipe.sharedBy && (
                          <span className="text-[10px] font-handwriting text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                            ❤️ {recipe.sharedBy}
                          </span>
                        )}
                      </div>

                      <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-snug">
                        {recipe.title}
                      </h2>

                      {/* Interactive 5-Star Rating & Partner Badges */}
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <div 
                          className="flex items-center gap-0.5 bg-amber-50/90 border border-amber-200/80 px-2 py-0.5 rounded-full shadow-2xs"
                          title={`Click any star to rate this dish as ${activeRater}!`}
                        >
                          {[1, 2, 3, 4, 5].map((starIdx) => {
                            const isFilled = (recipe.rating || 0) >= starIdx;
                            return (
                              <button
                                key={starIdx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRateRecipe(recipe.id, starIdx, activeRater);
                                }}
                                className="p-0.5 text-amber-400 hover:text-amber-500 hover:scale-125 transition-all cursor-pointer"
                                title={`Rate ${starIdx} star${starIdx > 1 ? 's' : ''} as ${activeRater}`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    isFilled ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                                  }`}
                                />
                              </button>
                            );
                          })}
                          <span className="text-[11px] font-bold text-amber-900 ml-1">
                            {recipe.rating ? `${recipe.rating.toFixed(1)} ★` : 'Rate'}
                          </span>
                        </div>

                        {/* Quick Persona Switcher Pill */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetActiveRater(activeRater === partner1 ? partner2 : partner1);
                          }}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 shadow-2xs ${
                            activeRater === partner2
                              ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                          }`}
                          title={`Currently rating as ${activeRater}. Click to switch to ${activeRater === partner1 ? partner2 : partner1}.`}
                        >
                          <span>{activeRater === partner2 ? `👨‍🍳 ${partner2}` : `👩‍🦰 ${partner1}`}</span>
                          <span className="text-[8px] uppercase tracking-wider opacity-60">⇄ switch</span>
                        </button>

                        {/* Partner Rating Badges */}
                        {recipe.partnerRatings && Object.keys(recipe.partnerRatings).length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap">
                            {Object.entries(recipe.partnerRatings).map(([author, score]) => (
                              <button
                                key={author}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSetActiveRater(author);
                                }}
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border inline-flex items-center gap-0.5 cursor-pointer transition-all hover:scale-105 ${
                                  author === partner1
                                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200'
                                    : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200'
                                }`}
                                title={`${author}'s rating: ${score}/5 (click to switch active rater to ${author})`}
                              >
                                <span>{author === partner1 ? '👩‍🦰' : '👨‍🍳'}</span>
                                <span>{author}: {score}★</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quick Action Buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleToggleFavorite(recipe.id)}
                        className={`p-1.5 rounded-full border transition-colors cursor-pointer ${
                          recipe.favorite
                            ? 'bg-rose-50 border-rose-200 text-rose-500'
                            : 'bg-white border-stone-200 text-stone-400 hover:text-stone-700'
                        }`}
                        title={recipe.favorite ? 'Favorited' : 'Add to Favorites'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${recipe.favorite ? 'fill-rose-500' : ''}`} />
                      </button>

                      {isUnlocked && (
                        <>
                          <button
                            onClick={() => {
                              setEditingRecipe(recipe);
                              setIsAddModalOpen(true);
                            }}
                            className="p-1.5 rounded-full bg-white hover:bg-stone-100 text-stone-600 border border-stone-200 transition-colors cursor-pointer"
                            title="Edit Recipe"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteRecipe(recipe.id)}
                            className="p-1.5 rounded-full bg-white hover:bg-red-50 text-red-500 border border-stone-200 transition-colors cursor-pointer"
                            title="Delete Recipe"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Compact Media Section: Recipe Card Image / Video / Reel */}
                  {(recipe.imageUrl || recipe.videoUrl) && (
                    <div className="mb-3 rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 relative group">
                      {recipe.videoUrl && videoEmbed ? (
                        <div className="aspect-video w-full bg-black relative">
                          {videoEmbed.type === 'direct' ? (
                            <video
                              src={videoEmbed.src}
                              controls
                              className="w-full h-full object-cover max-h-48"
                            />
                          ) : (
                            <iframe
                              src={videoEmbed.embedUrl}
                              className="w-full h-full border-0 min-h-[180px]"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              title={recipe.title}
                            />
                          )}
                        </div>
                      ) : recipe.imageUrl ? (
                        <div
                          onClick={() => setActiveImageCard(recipe.imageUrl!)}
                          className="relative aspect-auto max-h-[220px] overflow-hidden cursor-zoom-in flex items-center justify-center bg-stone-100"
                          title="Click to view full recipe card"
                        >
                          <img
                            src={formatImageUrl(recipe.imageUrl)}
                            alt={recipe.title}
                            className="w-full h-auto max-h-[220px] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            loading="lazy"
                          />
                          <div className="absolute bottom-2 right-2 bg-stone-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-lg backdrop-blur-xs flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                            <Maximize2 className="w-2.5 h-2.5" />
                            <span>Enlarge</span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* External Links */}
                  {(recipe.sourceUrl || recipe.videoUrl) && (
                    <div className="flex items-center gap-1.5 flex-wrap mb-2.5">
                      {recipe.videoUrl && (
                        <a
                          href={recipe.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 rounded-full text-[11px] font-bold transition-colors"
                        >
                          {recipe.videoUrl.includes('instagram.com') ? (
                            <InstagramIcon className="w-3 h-3" />
                          ) : (
                            <Video className="w-3 h-3" />
                          )}
                          <span>Video Reel</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      {recipe.sourceUrl && (
                        <a
                          href={recipe.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200 rounded-full text-[11px] font-bold transition-colors"
                        >
                          <Utensils className="w-2.5 h-2.5 text-stone-500" />
                          <span>Source Recipe</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Compact Toggle Button: Click to show/hide steps and shopping list */}
                  {hasDetails ? (
                    <button
                      type="button"
                      onClick={() => toggleCardExpansion(recipe.id)}
                      className="w-full mt-1 mb-2 py-2 px-3 rounded-2xl bg-stone-100/90 hover:bg-stone-200/80 text-stone-700 text-xs font-bold flex items-center justify-between transition-all cursor-pointer border border-stone-200/80 shadow-2xs"
                    >
                      <div className="flex items-center gap-2 text-[11px]">
                        {hasIngredients && (
                          <span className="flex items-center gap-1 text-amber-900 font-semibold">
                            <span>📋</span>
                            <span>{recipe.shoppingList.length} items</span>
                          </span>
                        )}
                        {hasIngredients && hasSteps && <span className="text-stone-300">•</span>}
                        {hasSteps && (
                          <span className="flex items-center gap-1 text-rose-900 font-semibold">
                            <span>🍳</span>
                            <span>{recipe.steps.length} steps</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-rose-600 font-bold text-xs">
                        <span>{isExpanded ? 'Hide Details' : 'View Ingredients & Steps'}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>
                  ) : null}

                  {/* Expanded Section: Shopping List & Cooking Steps (Hidden when empty or collapsed) */}
                  {isExpanded && hasDetails && (
                    <div className="space-y-3 pt-2 border-t border-stone-200/80 animate-in fade-in duration-200">
                      {/* Column 1: Shopping List (Only rendered if items exist!) */}
                      {hasIngredients && (
                        <div className="bg-amber-50/50 rounded-2xl p-3 border border-amber-200/60">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-950 flex items-center gap-1">
                              <span>📋 Shopping List</span>
                            </span>

                            <button
                              onClick={() => handleCopyShoppingList(recipe)}
                              className="text-[10px] font-bold text-amber-800 hover:text-amber-950 flex items-center gap-1 transition-colors cursor-pointer"
                              title="Copy list to clipboard"
                            >
                              {copiedRecipeId === recipe.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-700">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy List</span>
                                </>
                              )}
                            </button>
                          </div>

                          <ul className="space-y-1.5 text-xs">
                            {recipe.shoppingList.map((item) => (
                              <li
                                key={item.id}
                                onClick={() => handleToggleIngredient(recipe.id, item.id)}
                                className="flex items-start gap-2 cursor-pointer group select-none"
                              >
                                <span className="mt-0.5 text-rose-500 group-hover:scale-110 transition-transform">
                                  {item.checked ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-600" />
                                  )}
                                </span>
                                <span
                                  className={`leading-snug transition-colors text-[11px] ${
                                    item.checked
                                      ? 'line-through text-stone-400'
                                      : 'text-stone-800 font-medium'
                                  }`}
                                >
                                  {item.text}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Column 2: Steps Guide (Only rendered if steps exist!) */}
                      {hasSteps && (
                        <div className="bg-rose-50/40 rounded-2xl p-3 border border-rose-200/60">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-950 flex items-center gap-1">
                              <span>🍳 Steps to Make</span>
                            </span>
                            <span className="text-[10px] text-stone-500 font-bold">
                              {recipe.steps.length} steps
                            </span>
                          </div>

                          <ol className="space-y-2 text-xs">
                            {recipe.steps.map((st) => (
                              <li key={st.id} className="flex items-start gap-2">
                                <span className="w-4 h-4 rounded-full bg-rose-200 text-rose-800 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                  {st.stepNumber}
                                </span>
                                <div className="flex-1">
                                  <p className="text-stone-800 leading-snug font-medium text-[11px]">
                                    {st.instruction}
                                  </p>
                                  {st.timerMinutes && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveTimerSeconds(st.timerMinutes! * 60);
                                        setIsTimerRunning(true);
                                      }}
                                      className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 transition-colors cursor-pointer"
                                    >
                                      <Timer className="w-3 h-3 text-amber-700" />
                                      <span>Start {st.timerMinutes}m Timer</span>
                                    </button>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {/* Notes / Chef's Secret Tip */}
                      {recipe.notes && (
                        <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200/80 text-[11px] text-stone-700 font-handwriting text-sm leading-snug">
                          💬 "{recipe.notes}"
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tasting Notes & Reviews Section */}
                  {openCommentsCardIds[recipe.id] && (
                    <RecipeCommentsSection
                      recipe={recipe}
                      partner1={partner1}
                      partner2={partner2}
                      defaultAuthor={activeRater}
                      onAddComment={handleAddComment}
                      onDeleteComment={handleDeleteComment}
                      onEnlargeImage={(url) => setActiveImageCard(url)}
                    />
                  )}
                </div>

                {/* Footer Action Bar */}
                <div className="mt-3 pt-2.5 border-t border-stone-200/80 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleIncrementCooked(recipe)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
                      title="Mark as cooked together!"
                    >
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      <span>Cooked {recipe.cookedCount ? `(${recipe.cookedCount}x)` : 'Together ✅'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleComments(recipe.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition-all active:scale-95 cursor-pointer border shadow-2xs ${
                        openCommentsCardIds[recipe.id]
                          ? 'bg-rose-500 text-white border-rose-500'
                          : (recipe.comments?.length || 0) > 0
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-200'
                      }`}
                      title="View or add tasting notes & reviews"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>
                        {(recipe.comments?.length || 0) > 0
                          ? `${recipe.comments!.length} Tasting Note${recipe.comments!.length > 1 ? 's' : ''}`
                          : 'Tasting Notes'}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {hasIngredients && (
                      <button
                        type="button"
                        onClick={() => toggleMealPlanRecipe(recipe.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all active:scale-95 cursor-pointer border ${
                          mealPlanRecipeIds.includes(recipe.id)
                            ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                        }`}
                        title="Add/remove this recipe's ingredients to your combined grocery list"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>{mealPlanRecipeIds.includes(recipe.id) ? 'In List ✓' : '+ Grocery'}</span>
                      </button>
                    )}

                    {/* Cook Mode Button (Only enabled if steps exist) */}
                    {hasSteps && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCookModeRecipe(recipe);
                          setActiveCookStepIdx(0);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-[11px] font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                      >
                        <Flame className="w-3 h-3" />
                        <span>Cook Mode</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= COMBINED GROCERY LIST MODAL ================= */}
      {isGroceryMergeOpen && mealPlanRecipes.length > 0 && (
        <div
          className="fixed inset-0 z-[99999] overflow-y-auto overscroll-contain bg-black/70 backdrop-blur-xs p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsGroceryMergeOpen(false);
          }}
        >
          <div className="min-h-full flex items-start sm:items-center justify-center py-4">
            <div className="bg-[#fdfcf9] border-2 border-stone-200 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative">
              <button
                type="button"
                onClick={() => setIsGroceryMergeOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-200 text-stone-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 mb-1">
                <ShoppingCart className="w-5 h-5 text-amber-600" />
                <h3 className="font-serif text-xl font-bold text-stone-900">
                  Combined Grocery List
                </h3>
              </div>
              <p className="text-xs text-stone-600 mb-4">
                Check off items you already have in the kitchen, then copy the rest for your grocery run!
              </p>

              <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
                {mealPlanRecipes.map((r) => (
                  <div key={r.id} className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-xs text-amber-950">🍳 {r.title}</h4>
                      <button
                        type="button"
                        onClick={() => toggleMealPlanRecipe(r.id)}
                        className="text-[10px] font-bold text-stone-500 hover:text-red-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-xs">
                      {r.shoppingList.map((item) => (
                        <li
                          key={item.id}
                          onClick={() => handleToggleIngredient(r.id, item.id)}
                          className="flex items-start gap-2 cursor-pointer group select-none"
                        >
                          {item.checked ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-amber-500/70 group-hover:text-amber-700 shrink-0 mt-0.5" />
                          )}
                          <span className={item.checked ? 'line-through text-stone-400' : 'text-stone-800 font-medium'}>
                            {item.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="pt-4 mt-4 border-t border-stone-200 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-600">
                  {totalMealPlanIngredients} items needed
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMergedGroceryList}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    {copiedMergedGrocery ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedMergedGrocery ? 'Copied List!' : 'Copy Unchecked Items'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= LIGHTBOX MODAL: FULL RESOLUTION RECIPE CARD ================= */}
      {activeImageCard && (
        <div 
          className="fixed inset-0 z-[99999] bg-black/90 backdrop-blur-md p-4 flex items-center justify-center animate-in fade-in duration-200"
          onClick={() => setActiveImageCard(null)}
        >
          <div className="relative max-w-4xl max-h-[92vh] flex flex-col items-center">
            <button
              onClick={() => setActiveImageCard(null)}
              className="absolute -top-10 right-0 text-white hover:text-rose-400 p-2 cursor-pointer font-bold text-sm flex items-center gap-1"
            >
              <X className="w-5 h-5" />
              <span>Close</span>
            </button>
            <img
              src={activeImageCard}
              alt="Enlarged Recipe Card"
              className="max-h-[85vh] max-w-full rounded-2xl shadow-2xl object-contain border-2 border-white/20"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* ================= COOK MODE MODAL ================= */}
      {activeCookModeRecipe && (
        <div className="fixed inset-0 z-[99999] bg-stone-950/95 backdrop-blur-md p-4 sm:p-6 flex flex-col justify-between text-white animate-in zoom-in-95 duration-200 overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <span className="text-xs font-bold text-rose-400 uppercase tracking-widest">
                Cook Mode 👨‍🍳👩‍🍳
              </span>
              <h2 className="text-lg sm:text-2xl font-serif font-bold text-white">
                {activeCookModeRecipe.title}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {/* Active Timer Pill if Running */}
              {activeTimerSeconds !== null && (
                <div className="bg-amber-500/20 border border-amber-400/40 px-3 py-1 rounded-full flex items-center gap-1.5 text-amber-300 font-mono text-sm font-bold">
                  <Timer className="w-4 h-4 animate-spin" />
                  <span>
                    {Math.floor(activeTimerSeconds / 60)}:
                    {String(activeTimerSeconds % 60).padStart(2, '0')}
                  </span>
                  <button
                    onClick={() => {
                      setActiveTimerSeconds(null);
                      setIsTimerRunning(false);
                    }}
                    className="ml-1 text-white/50 hover:text-white"
                  >
                    ✕
                  </button>
                </div>
              )}

              <button
                onClick={() => setActiveCookModeRecipe(null)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Current Step Display */}
          <div className="my-auto max-w-3xl mx-auto w-full py-8 text-center">
            <span className="text-xs font-mono font-bold bg-white/10 text-stone-300 px-3 py-1 rounded-full mb-4 inline-block">
              Step {activeCookStepIdx + 1} of {activeCookModeRecipe.steps.length}
            </span>

            <p className="font-serif text-2xl sm:text-4xl font-bold leading-relaxed sm:leading-snug text-white mt-2 mb-6">
              {activeCookModeRecipe.steps[activeCookStepIdx]?.instruction}
            </p>

            {activeCookModeRecipe.steps[activeCookStepIdx]?.timerMinutes && (
              <button
                type="button"
                onClick={() => {
                  setActiveTimerSeconds(
                    activeCookModeRecipe.steps[activeCookStepIdx].timerMinutes! * 60
                  );
                  setIsTimerRunning(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-sm shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <Timer className="w-4 h-4" />
                <span>
                  Start {activeCookModeRecipe.steps[activeCookStepIdx].timerMinutes}m Timer
                </span>
              </button>
            )}
          </div>

          {/* Bottom Step Navigation */}
          <div className="flex items-center justify-between border-t border-white/10 pt-4 max-w-3xl mx-auto w-full">
            <button
              onClick={() => setActiveCookStepIdx((prev) => Math.max(0, prev - 1))}
              disabled={activeCookStepIdx === 0}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold cursor-pointer"
            >
              ← Previous Step
            </button>

            <span className="text-xs font-mono text-stone-400">
              {activeCookStepIdx + 1} / {activeCookModeRecipe.steps.length}
            </span>

            <button
              onClick={() => {
                if (activeCookStepIdx < activeCookModeRecipe.steps.length - 1) {
                  setActiveCookStepIdx((prev) => prev + 1);
                } else {
                  handleIncrementCooked(activeCookModeRecipe);
                  alert('🎉 Bon Appétit! You finished cooking together!');
                  setActiveCookModeRecipe(null);
                }
              }}
              className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer shadow-md"
            >
              {activeCookStepIdx < activeCookModeRecipe.steps.length - 1 ? 'Next Step →' : 'Finish & Feast! 🍽️'}
            </button>
          </div>
        </div>
      )}

      {/* ================= ADD / EDIT RECIPE MODAL ================= */}
      {isAddModalOpen && (
        <RecipeFormModal
          recipe={editingRecipe}
          partner1={partner1}
          partner2={partner2}
          settings={settings}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingRecipe(null);
          }}
          onSave={handleSaveRecipe}
        />
      )}
    </div>
  );
};

// ================= COMPONENT: RECIPE TASTING NOTES & REVIEWS FEED =================
interface RecipeCommentsSectionProps {
  recipe: RecipeCard;
  partner1: string;
  partner2: string;
  defaultAuthor?: string;
  onAddComment: (recipeId: string, comment: Omit<RecipeComment, 'id' | 'createdAt'>) => void;
  onDeleteComment: (recipeId: string, commentId: string) => void;
  onEnlargeImage: (url: string) => void;
  settings?: CoupleSettings;
}

function formatCommentDate(timestamp: number): string {
  if (!timestamp) return '';
  const diffHours = (Date.now() - timestamp) / (1000 * 60 * 60);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${Math.floor(diffHours)}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

const QUICK_TAGS = [
  '🤤 10/10 Must Repeat',
  '🍷 Date Night',
  '👨‍🍳 Chef Approved',
  '⏱️ Super Easy',
  '🌶️ Spicy Kick',
  '🧁 Sweet Perfection',
  '🧂 Tweaked Seasoning',
  '🥖 Paired with Bread',
];

const RecipeCommentsSection: React.FC<RecipeCommentsSectionProps> = ({
  recipe,
  partner1,
  partner2,
  defaultAuthor,
  onAddComment,
  onDeleteComment,
  onEnlargeImage,
  settings,
}) => {
  const [author, setAuthor] = useState<string>(defaultAuthor || partner1);

  useEffect(() => {
    if (defaultAuthor) {
      setAuthor(defaultAuthor);
    }
  }, [defaultAuthor]);
  const [rating, setRating] = useState<number>(5);
  const [selectedTag, setSelectedTag] = useState<string>('🤤 10/10 Must Repeat');
  const [text, setText] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [showPhotoInput, setShowPhotoInput] = useState(false);

  const comments = recipe.comments || [];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingPhoto(true);
      const activeSettings = settings || initialSettings;
      const res = await uploadImage(file, activeSettings);
      setPhotoUrl(res.url);
    } catch (err) {
      console.error('Error uploading tasting photo:', err);
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !photoUrl) return;

    onAddComment(recipe.id, {
      author,
      rating,
      tag: selectedTag || undefined,
      text: text.trim(),
      photoUrl: photoUrl.trim() || undefined,
    });

    setText('');
    setPhotoUrl('');
    setShowPhotoInput(false);
  };

  return (
    <div className="space-y-3 pt-3 mt-2 border-t border-stone-200/90 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-rose-950 flex items-center gap-1.5">
          <MessageCircle className="w-3.5 h-3.5 text-rose-500" />
          <span>Tasting Notes &amp; Reviews ({comments.length})</span>
        </span>
        <span className="text-[10px] text-stone-500 font-bold">
          {partner1} &amp; {partner2}'s Kitchen
        </span>
      </div>

      {/* Feed of Existing Comments */}
      {comments.length === 0 ? (
        <div className="p-3 bg-stone-50 rounded-2xl border border-dashed border-stone-200 text-center">
          <p className="text-xs font-medium text-stone-600">
            No tasting notes yet! Cooked this dish? Share your rating and tweaks below. 🍳
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {comments.map((c) => {
            const isP1 = c.author === partner1;
            const isBoth = c.author === 'Both' || c.author.includes('&');
            return (
              <div
                key={c.id}
                className="p-3 rounded-2xl bg-white border border-stone-200/90 shadow-2xs hover:shadow-xs transition-shadow"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                        isBoth
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : isP1
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-blue-50 text-blue-800 border-blue-200'
                      }`}
                    >
                      <span>{isBoth ? '👫' : isP1 ? '👩‍🦰' : '👨‍🍳'}</span>
                      <span>{c.author}</span>
                    </span>

                    {c.rating && (
                      <span className="inline-flex items-center gap-0.5 text-amber-500 text-xs font-bold">
                        {Array.from({ length: c.rating }).map((_, i) => (
                          <Star key={i} className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        ))}
                      </span>
                    )}

                    {c.tag && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-700">
                        {c.tag}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-stone-400 font-mono">
                      {formatCommentDate(c.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteComment(recipe.id, c.id)}
                      className="text-stone-300 hover:text-red-500 p-0.5 rounded-sm transition-colors cursor-pointer"
                      title="Delete tasting note"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {c.text && (
                  <p className="text-xs text-stone-800 leading-relaxed font-medium whitespace-pre-wrap">
                    {c.text}
                  </p>
                )}

                {c.photoUrl && (
                  <div className="mt-2">
                    <img
                      src={formatImageUrl(c.photoUrl)}
                      alt="Cooked dish"
                      onClick={() => onEnlargeImage(c.photoUrl!)}
                      className="w-20 h-20 rounded-xl object-cover border border-stone-200 shadow-2xs hover:scale-105 transition-transform cursor-zoom-in"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Tasting Note Form */}
      <form onSubmit={handleSubmit} className="p-3 bg-stone-50/90 rounded-2xl border border-stone-200/90 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          {/* Author Toggle */}
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-stone-200">
            {[
              { id: partner1, label: `👩‍🦰 ${partner1}` },
              { id: partner2, label: `👨‍🍳 ${partner2}` },
              { id: 'Both', label: '👫 Both' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setAuthor(p.id)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                  author === p.id
                    ? 'bg-rose-500 text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Star Rating Picker */}
          <div className="flex items-center gap-0.5 bg-white px-2 py-1 rounded-xl border border-stone-200">
            <span className="text-[10px] font-bold text-stone-500 mr-1">Rating:</span>
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRating(s)}
                className="p-0.5 text-amber-400 hover:scale-125 transition-transform cursor-pointer"
                title={`${s} star`}
              >
                <Star
                  className={`w-3 h-3 ${
                    rating >= s ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Quick Reaction Tag Chips */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
          {QUICK_TAGS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTag(selectedTag === t ? '' : t)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                selectedTag === t
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Note Textarea */}
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Write tasting notes as ${author}... (e.g. how it tasted, tweaks, paired drinks)`}
          className="w-full px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 text-stone-900 placeholder:text-stone-400 resize-none"
        />

        {/* Photo Attachment preview or input */}
        {photoUrl ? (
          <div className="flex items-center gap-2 p-1.5 bg-white rounded-xl border border-stone-200">
            <img src={formatImageUrl(photoUrl)} alt="Dish" className="w-10 h-10 rounded-lg object-cover" />
            <span className="text-[10px] text-stone-600 font-medium flex-1 truncate">Photo attached</span>
            <button
              type="button"
              onClick={() => setPhotoUrl('')}
              className="text-[10px] text-red-500 font-bold px-1.5 hover:text-red-700 cursor-pointer"
            >
              Remove
            </button>
          </div>
        ) : showPhotoInput ? (
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="text-[10px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-rose-50 file:text-rose-700 hover:file:bg-rose-100 cursor-pointer"
            />
            {isUploadingPhoto && <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />}
          </div>
        ) : null}

        {/* Actions Row */}
        <div className="flex items-center justify-between pt-1">
          {!photoUrl && !showPhotoInput && (
            <button
              type="button"
              onClick={() => setShowPhotoInput(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-600 hover:text-rose-600 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Attach Photo</span>
            </button>
          )}

          <div className="ml-auto">
            <button
              type="submit"
              disabled={!text.trim() && !photoUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
            >
              <Send className="w-3 h-3" />
              <span>Post Note</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

// ================= MODAL: ADD / EDIT RECIPE WITH AUTO-EXTRACTION & DEVICE UPLOAD =================
interface RecipeFormModalProps {
  recipe: RecipeCard | null;
  partner1: string;
  partner2: string;
  settings?: CoupleSettings;
  onClose: () => void;
  onSave: (recipe: RecipeCard) => void;
}

const RecipeFormModal: React.FC<RecipeFormModalProps> = ({
  recipe,
  partner1,
  partner2,
  settings,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(recipe?.title || '');
  const [category, setCategory] = useState<RecipeCategory>(recipe?.category || 'dinner');
  const [servings, setServings] = useState(recipe?.servings || '2 servings');
  const [cookTime, setCookTime] = useState(recipe?.cookTime || '20 mins');
  const [imageUrl, setImageUrl] = useState(recipe?.imageUrl || '');
  const [videoUrl, setVideoUrl] = useState(recipe?.videoUrl || '');
  const [sourceUrl, setSourceUrl] = useState(recipe?.sourceUrl || '');
  const [notes, setNotes] = useState(recipe?.notes || '');
  const [rating, setRating] = useState<number>(recipe?.rating || 5);
  const [sharedBy, setSharedBy] = useState<string>(
    recipe?.sharedBy || 'Both'
  );

  // Shopping list as multiline text
  const [ingredientsText, setIngredientsText] = useState(
    recipe?.shoppingList.map((i) => i.text).join('\n') || ''
  );

  // Steps as multiline text
  const [stepsText, setStepsText] = useState(
    recipe?.steps.map((s) => s.instruction).join('\n') || ''
  );

  // Uploading states
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  // Auto-extraction states
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState<string | null>(null);
  const [extractSuccessBanner, setExtractSuccessBanner] = useState<string | null>(null);

  // Quick Paste raw text modal
  const [showQuickPaste, setShowQuickPaste] = useState(false);
  const [quickPasteText, setQuickPasteText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const titleInputRef = React.useRef<HTMLInputElement | null>(null);

  // Handle Image Upload from Device
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    setFormError(null);
    try {
      const activeSettings = settings || initialSettings;
      const result = await uploadImage(file, activeSettings);
      setImageUrl(result.url);

      // Automatically scan the uploaded recipe card using the crisp original File if the form is blank
      if (!title.trim() && !ingredientsText.trim() && !stepsText.trim()) {
        handleAutoExtractImage(file);
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      setFormError('Could not upload image. Please try a smaller image or paste an image link.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  // Handle Video Upload from Device
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingVideo(true);
    try {
      const activeSettings = settings || initialSettings;
      const result = await uploadImage(file, activeSettings);
      setVideoUrl(result.url);
    } catch (err) {
      console.error('Video upload failed:', err);
      alert('Could not upload video. Please check format or file size.');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  // Extract from image helper
  const handleAutoExtractImage = async (imgSrc: string | File) => {
    if (!imgSrc) return;
    setIsExtracting(true);
    setExtractStatus('Scanning image...');

    try {
      const result = await extractRecipeFromImage(imgSrc, (percent, status) => {
        setExtractStatus(`${status} (${percent}%)`);
      });

      if (result.title && !title) setTitle(result.title);
      if (result.servings) setServings(result.servings);
      if (result.cookTime) setCookTime(result.cookTime);
      if (result.category) setCategory(result.category);

      if (result.ingredients.length > 0) {
        setIngredientsText(result.ingredients.join('\n'));
      }
      if (result.steps.length > 0) {
        setStepsText(result.steps.map((st, i) => `${i + 1}. ${st}`).join('\n'));
      }

      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.6 },
      });

      setExtractSuccessBanner(
        `Pulled ${result.ingredients.length} shopping list items & ${result.steps.length} cooking steps!`
      );
    } catch (err) {
      console.error('OCR extraction failed:', err);
      alert('Could not extract text from this image. You can still type or quick-paste the ingredients.');
    } finally {
      setIsExtracting(false);
      setExtractStatus(null);
    }
  };

  // Auto-Extract from URL or Image
  const handleAutoExtract = async () => {
    if (imageUrl) {
      await handleAutoExtractImage(imageUrl);
      return;
    }

    const targetUrl = sourceUrl || videoUrl;
    if (!targetUrl) {
      alert('Please upload an image or enter a recipe/video link first to auto-extract details.');
      return;
    }

    setIsExtracting(true);
    setExtractStatus('Reading link...');

    try {
      const result = await extractRecipeFromUrl(targetUrl, (percent, status) => {
        setExtractStatus(`${status} (${percent}%)`);
      });

      if (result.title && !title) setTitle(result.title);
      if (result.servings) setServings(result.servings);
      if (result.cookTime) setCookTime(result.cookTime);
      if (result.imageUrl && !imageUrl) setImageUrl(result.imageUrl);

      if (result.ingredients.length > 0) {
        setIngredientsText(result.ingredients.join('\n'));
      }
      if (result.steps.length > 0) {
        setStepsText(result.steps.map((st, i) => `${i + 1}. ${st}`).join('\n'));
      }

      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.6 },
      });

      setExtractSuccessBanner(
        result.ingredients.length > 0
          ? `Pulled ${result.ingredients.length} shopping list items & ${result.steps.length} cooking steps!`
          : `Extracted recipe details!`
      );
    } catch (err) {
      console.error('URL extraction failed:', err);
      alert('Could not pull recipe from this link. You can still type or quick-paste the ingredients.');
    } finally {
      setIsExtracting(false);
      setExtractStatus(null);
    }
  };

  // Quick Paste text parsing
  const handleApplyQuickPaste = () => {
    if (!quickPasteText.trim()) return;
    const parsed = parseRecipeText(quickPasteText);

    if (parsed.title && !title) setTitle(parsed.title);
    if (parsed.servings) setServings(parsed.servings);
    if (parsed.cookTime) setCookTime(parsed.cookTime);
    if (parsed.category) setCategory(parsed.category);

    if (parsed.ingredients.length > 0) {
      setIngredientsText(parsed.ingredients.join('\n'));
    }
    if (parsed.steps.length > 0) {
      setStepsText(parsed.steps.map((st, i) => `${i + 1}. ${st}`).join('\n'));
    }

    setShowQuickPaste(false);
    setQuickPasteText('');
    setExtractSuccessBanner(`Formatted ${parsed.ingredients.length} items & ${parsed.steps.length} steps!`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim()) {
      setFormError('Please enter a Recipe Title at the top before saving!');
      titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInputRef.current?.focus();
      return;
    }

    const shoppingList: RecipeIngredient[] = ingredientsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        id: `ing-${Date.now()}-${idx}`,
        text,
        checked: false,
      }));

    const steps: RecipeStep[] = stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((instruction, idx) => ({
        id: `step-${Date.now()}-${idx}`,
        stepNumber: idx + 1,
        instruction,
      }));

    const newRecipe: RecipeCard = {
      id: recipe?.id || `recipe-${Date.now()}`,
      title: title.trim(),
      category,
      servings: servings.trim() || undefined,
      cookTime: cookTime.trim() || undefined,
      rating: rating ?? recipe?.rating ?? 5,
      partnerRatings: recipe?.partnerRatings || {
        [sharedBy === 'Both' ? partner1 : sharedBy]: rating || 5,
      },
      comments: recipe?.comments || [],
      imageUrl: imageUrl.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
      sourceUrl: sourceUrl.trim() || undefined,
      notes: notes.trim() || undefined,
      sharedBy,
      shoppingList,
      steps,
      cookedCount: recipe?.cookedCount || 0,
      favorite: recipe?.favorite ?? false,
      createdAt: recipe?.createdAt || Date.now(),
    };

    onSave(newRecipe);
  };

  return (
    <div className="fixed inset-0 z-[99999] overflow-y-auto overscroll-contain p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="min-h-full flex items-start sm:items-center justify-center py-4">
        <div className="bg-[#fdfcf9] border-2 border-stone-200 rounded-3xl max-w-xl w-full p-5 sm:p-7 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-200 text-stone-500 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mb-1">
          {recipe ? 'Edit Recipe Card' : 'Add Date Night Recipe Card 🍳'}
        </h3>
        <p className="text-xs text-stone-600 mb-3">
          Upload recipe card photos from your device, video reels, or auto-extract steps &amp; shopping lists!
        </p>

        {/* AI Auto-Extraction Banner */}
        <div className="bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 p-3 rounded-2xl border border-rose-200/80 mb-3.5 flex flex-col sm:flex-row items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <div className="font-bold text-xs text-stone-900 flex items-center gap-1.5">
                <span>Magic Recipe Auto-Fill</span>
                <span className="text-[9px] bg-rose-200 text-rose-800 px-1.5 py-0.2 rounded-full font-bold">
                  AI OCR
                </span>
              </div>
              <p className="text-[11px] text-stone-600">
                Automatically pull steps &amp; ingredients from your uploaded photo or link!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleAutoExtract}
              disabled={isExtracting || (!imageUrl && !videoUrl && !sourceUrl)}
              className="flex-1 sm:flex-none px-3.5 py-1.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{extractStatus || 'Pulling...'}</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Auto-Fill Details ✨</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowQuickPaste(true)}
              className="p-1.5 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 text-xs font-bold transition-colors cursor-pointer"
              title="Paste raw recipe text"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Success Banner */}
        {extractSuccessBanner && (
          <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center justify-between animate-in fade-in">
            <span>🎉 {extractSuccessBanner}</span>
            <button
              type="button"
              onClick={() => setExtractSuccessBanner(null)}
              className="text-emerald-600 hover:text-emerald-900 text-sm ml-2"
            >
              ✕
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-stone-800 mb-1">Recipe Title *</label>
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Blackened Cajun Chicken Pasta..."
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl font-bold text-sm focus:ring-2 focus:ring-rose-400 focus:outline-hidden ${
                formError && !title.trim() ? 'border-red-400 bg-red-50/50' : 'border-stone-200'
              }`}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block font-bold text-stone-800 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-xl font-medium focus:ring-2 focus:ring-rose-400 focus:outline-hidden cursor-pointer"
              >
                <option value="dinner">🍝 Date Dinner</option>
                <option value="dessert">🍰 Sweet Treat</option>
                <option value="cocktail">🍸 Cocktail</option>
                <option value="snack">🥪 Quick Bite</option>
                <option value="brunch">🥞 Brunch</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-stone-800 mb-1">Servings</label>
              <input
                type="text"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="e.g. 2 servings"
                className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-800 mb-1">Cook Time</label>
              <input
                type="text"
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
                placeholder="e.g. 20 mins"
                className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-800 mb-1">Rating</label>
              <div className="flex items-center gap-0.5 px-2 py-1 bg-stone-50 border border-stone-200 rounded-xl h-[34px]">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-0.5 text-amber-400 hover:scale-125 transition-transform cursor-pointer"
                    title={`Rate ${s} stars`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        rating >= s ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Recipe Image: Device Upload OR URL Link */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-stone-800 flex items-center gap-1.5">
                <FileImage className="w-3.5 h-3.5 text-rose-500" />
                <span>Recipe Card Image / Photo</span>
              </label>

              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="text-[10px] text-red-500 hover:text-red-700 font-bold"
                >
                  Remove Image
                </button>
              )}
            </div>

            {imageUrl ? (
              <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-stone-200">
                <img
                  src={formatImageUrl(imageUrl)}
                  alt="Preview"
                  className="w-16 h-16 rounded-lg object-cover border border-stone-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-stone-800 truncate">
                    Photo attached
                  </p>
                  <button
                    type="button"
                    onClick={() => handleAutoExtractImage(imageUrl)}
                    disabled={isExtracting}
                    className="mt-1 text-[10px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Re-scan with AI OCR</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-xl cursor-pointer font-bold text-xs transition-colors shadow-2xs">
                  <Upload className="w-3.5 h-3.5 text-rose-500" />
                  <span>{isUploadingImage ? 'Uploading Image...' : 'Upload Photo from Device'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={isUploadingImage}
                  />
                </label>

                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste image URL (Google Drive, Cloudinary)..."
                  className="flex-1 px-2.5 py-1.5 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:outline-hidden text-[11px]"
                />
              </div>
            )}
          </div>

          {/* Video Reel: Device Upload OR Link */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-stone-800 flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-pink-500" />
                <span>Cooking Video or Instagram Reel</span>
              </label>

              {videoUrl && (
                <button
                  type="button"
                  onClick={() => setVideoUrl('')}
                  className="text-[10px] text-red-500 hover:text-red-700 font-bold"
                >
                  Remove Video
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <label className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-xl cursor-pointer font-bold text-xs transition-colors shadow-2xs">
                <Upload className="w-3 h-3 text-pink-500" />
                <span>{isUploadingVideo ? 'Uploading Video...' : 'Upload Video File'}</span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  className="hidden"
                  disabled={isUploadingVideo}
                />
              </label>

              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Or paste Instagram Reel or YouTube link..."
                className="flex-1 px-2.5 py-1.5 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:outline-hidden text-[11px]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-800 mb-1">
              Webpage / Blog Source Link (optional)
            </label>
            <input
              type="text"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://myfavoritefoodblog.com/recipe"
              className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:outline-hidden text-[11px]"
            />
          </div>

          {/* Shopping List Items */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-stone-800">
                Shopping List (1 item per line - leave empty to hide from card)
              </label>
              {ingredientsText && (
                <span className="text-[10px] text-stone-500 font-bold">
                  {ingredientsText.split('\n').filter(Boolean).length} items
                </span>
              )}
            </div>
            <textarea
              rows={3}
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              placeholder="1 lb shaved ribeye steak&#10;1 green bell pepper&#10;8 oz sliced mushrooms..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl font-mono text-[11px] focus:ring-2 focus:ring-rose-400 focus:outline-hidden"
            />
          </div>

          {/* Cooking Steps */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-stone-800">
                Cooking Steps (1 step per line - leave empty to hide from card)
              </label>
              {stepsText && (
                <span className="text-[10px] text-stone-500 font-bold">
                  {stepsText.split('\n').filter(Boolean).length} steps
                </span>
              )}
            </div>
            <textarea
              rows={3}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder="1. Slice pepper, onion &amp; mushrooms.&#10;2. Cook veggies in butter until soft.&#10;3. Layer chips, steak, veggies and pour warm cheese sauce!"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl font-mono text-[11px] focus:ring-2 focus:ring-rose-400 focus:outline-hidden"
            />
          </div>

          {/* Notes & Shared By */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-stone-800 mb-1">Shared by</label>
              <select
                value={sharedBy}
                onChange={(e) => setSharedBy(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-xl font-medium focus:ring-2 focus:ring-rose-400 focus:outline-hidden cursor-pointer"
              >
                <option value="Both">💕 Both of Us</option>
                <option value={partner1}>👩‍🍳 {partner1}</option>
                <option value={partner2}>👨‍🍳 {partner2}</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-stone-800 mb-1">Sweet Note or Cooking Tip</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Best with cold cider on cozy movie nights!"
                className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:outline-hidden text-[11px]"
              />
            </div>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
              ⚠️ {formError}
            </div>
          )}

          {/* Submit */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white font-bold transition-all shadow-md active:scale-95 cursor-pointer"
            >
              {recipe ? 'Save Changes' : 'Add to Recipe Box'}
            </button>
          </div>
        </form>
        </div>
      </div>

      {/* Quick Paste Modal Sub-drawer */}
      {showQuickPaste && (
        <div className="fixed inset-0 z-[100000] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-bold text-sm text-stone-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-rose-500" />
                <span>Quick Paste Recipe Text</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowQuickPaste(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-stone-600 mb-3">
              Paste text copied from an Instagram caption, recipe blog, or notes app. We'll automatically sort out ingredients and steps!
            </p>
            <textarea
              rows={8}
              value={quickPasteText}
              onChange={(e) => setQuickPasteText(e.target.value)}
              placeholder="Paste recipe text here..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-rose-400 focus:outline-hidden mb-3"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickPaste(false)}
                className="px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyQuickPaste}
                className="px-4 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs shadow-xs"
              >
                Auto-Format into Recipe ✨
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
