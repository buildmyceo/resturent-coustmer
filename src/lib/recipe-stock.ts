import { SupabaseClient } from '@supabase/supabase-js';

export interface DishStockAvailability {
  dishId: string;
  maxServings: number;
  limitingIngredient: string;
  isOutOfStock: boolean;
}

const UNIT_CONVERSION: Record<string, { dim: string; toBase: number }> = {
  kg: { dim: 'weight', toBase: 1000 },
  kilogram: { dim: 'weight', toBase: 1000 },
  kgs: { dim: 'weight', toBase: 1000 },
  g: { dim: 'weight', toBase: 1 },
  gram: { dim: 'weight', toBase: 1 },
  grams: { dim: 'weight', toBase: 1 },
  gm: { dim: 'weight', toBase: 1 },
  gms: { dim: 'weight', toBase: 1 },
  mg: { dim: 'weight', toBase: 0.001 },
  litre: { dim: 'volume', toBase: 1000 },
  liter: { dim: 'volume', toBase: 1000 },
  l: { dim: 'volume', toBase: 1000 },
  ltr: { dim: 'volume', toBase: 1000 },
  litres: { dim: 'volume', toBase: 1000 },
  liters: { dim: 'volume', toBase: 1000 },
  ml: { dim: 'volume', toBase: 1 },
  piece: { dim: 'count', toBase: 1 },
  pcs: { dim: 'count', toBase: 1 },
  pc: { dim: 'count', toBase: 1 },
  nos: { dim: 'count', toBase: 1 },
  unit: { dim: 'count', toBase: 1 },
  dozen: { dim: 'count', toBase: 12 },
  doz: { dim: 'count', toBase: 12 },
  dz: { dim: 'count', toBase: 12 },
};

function normalizeUnit(u?: string | null): string {
  return String(u || '').trim().toLowerCase();
}

function convertQty(qty: number, fromUnit?: string | null, toUnit?: string | null): number | null {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (!from || !to || from === to) return qty;
  const f = UNIT_CONVERSION[from];
  const t = UNIT_CONVERSION[to];
  if (!f || !t || f.dim !== t.dim) return null;
  return (qty * f.toBase) / t.toBase;
}

/**
 * Computes how many servings of each dish can be prepared right now from active recipes
 * and current ingredient stock. Dishes with no active recipe are omitted (unlimited).
 */
export async function computeRecipeAvailability(
  admin: SupabaseClient,
  restaurantId: string,
  dishIds?: string[]
): Promise<Record<string, DishStockAvailability>> {
  const result: Record<string, DishStockAvailability> = {};
  if (!restaurantId) return result;

  try {
    let recQuery = admin
      .from('restaurant_recipes')
      .select('id, dish_id, yield_quantity, is_active')
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true);

    if (dishIds && dishIds.length > 0) {
      recQuery = recQuery.in('dish_id', dishIds);
    }

    const { data: recipes, error: recErr } = await recQuery;
    if (recErr || !recipes || recipes.length === 0) return result;

    const recipeIds = recipes.map((r: any) => r.id);
    let ingredients: any[] = [];
    const primaryIng = await admin
      .from('restaurant_recipe_ingredients')
      .select('recipe_id, inventory_item_id, quantity, unit, is_optional')
      .in('recipe_id', recipeIds);

    if (!primaryIng.error && primaryIng.data) {
      ingredients = primaryIng.data;
    } else {
      // Fallback if is_optional migration has not been run yet
      const fallbackIng = await admin
        .from('restaurant_recipe_ingredients')
        .select('recipe_id, inventory_item_id, quantity, unit')
        .in('recipe_id', recipeIds);
      if (fallbackIng.error || !fallbackIng.data) return result;
      ingredients = fallbackIng.data;
    }
    if (ingredients.length === 0) return result;

    const itemIds = Array.from(new Set(ingredients.map((i: any) => i.inventory_item_id).filter(Boolean)));
    const { data: items, error: itemErr } = await admin
      .from('restaurant_inventory_items')
      .select('id, name, current_stock, unit, status')
      .eq('restaurant_id', restaurantId)
      .in('id', itemIds);

    if (itemErr || !items || items.length === 0) return result;

    const itemById = new Map<string, any>();
    for (const it of items) itemById.set(it.id, it);

    const ingByRecipe = new Map<string, any[]>();
    for (const ing of ingredients) {
      const list = ingByRecipe.get(ing.recipe_id) || [];
      list.push(ing);
      ingByRecipe.set(ing.recipe_id, list);
    }

    for (const rec of recipes) {
      const ings = ingByRecipe.get(rec.id) || [];
      if (ings.length === 0) continue;

      const yieldQty = Math.max(0.01, Number(rec.yield_quantity || 1));
      let minServings = Infinity;
      let limitingIngredient = '';

      for (const ing of ings) {
        // Optional ingredients do NOT block ordering or mark a dish Sold Out
        if (ing.is_optional === true) continue;

        const inv = itemById.get(ing.inventory_item_id);
        if (!inv) continue;

        const requiredPerBatch = Number(ing.quantity || 0);
        if (requiredPerBatch <= 0) continue;

        // Treat archived/inactive items as 0 stock if referenced
        const stockInInvUnit = inv.status === 'inactive' ? 0 : Math.max(0, Number(inv.current_stock || 0));
        const requiredPerServing = requiredPerBatch / yieldQty;

        const convertedStock = convertQty(stockInInvUnit, inv.unit, ing.unit);
        const availableInIngUnit = convertedStock !== null ? convertedStock : stockInInvUnit;

        const possible = Math.max(0, Math.floor(availableInIngUnit / requiredPerServing));
        if (possible < minServings) {
          minServings = possible;
          limitingIngredient = inv.name || 'ingredient';
        }
      }

      if (minServings !== Infinity) {
        result[rec.dish_id] = {
          dishId: rec.dish_id,
          maxServings: minServings,
          limitingIngredient,
          isOutOfStock: minServings <= 0,
        };
      }
    }
  } catch (err) {
    console.warn('computeRecipeAvailability failed:', err);
  }

  return result;
}
