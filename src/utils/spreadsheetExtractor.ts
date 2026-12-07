import type {
    ImportProductItem,
    ImportRecipeIngredient,
    SpreadsheetCell,
    SpreadsheetProductsMapping,
    SpreadsheetRecipesMapping,
    SpreadsheetSheet,
} from '../services/api';

export type ProductUnitOption = 'g' | 'kg' | 'ml' | 'l' | 'un';

export interface DraftImportProduct extends ImportProductItem {
    localId: string;
    unit: ProductUnitOption;
    isDuplicate: boolean;
}

export interface DraftRecipeIngredient extends ImportRecipeIngredient {
    localId: string;
    occurrences: number;
    isMissingProduct: boolean;
}

export interface DraftImportRecipe {
    localId: string;
    sourceSheetName: string;
    name: string;
    description: string;
    category: string;
    yield: number;
    fixedCostsPercentage: number;
    variableCostsPercentage: number;
    profitPercentage: number;
    cardFeePercentage: number;
    platformFeePercentage: number;
    showInCatalog: boolean;
    isDuplicate: boolean;
    ingredients: DraftRecipeIngredient[];
}

export function normalizeSpreadsheetName(value: string): string {
    return value
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

export function columnNumberToLetter(col: number): string {
    let result = '';
    let n = col;
    while (n > 0) {
        const rem = (n - 1) % 26;
        result = String.fromCharCode(65 + rem) + result;
        n = Math.floor((n - 1) / 26);
    }
    return result;
}

export function getCellAt(
    sheet: SpreadsheetSheet | undefined,
    address?: string | null
): SpreadsheetCell | undefined {
    if (!sheet || !address) return undefined;
    const upper = address.trim().toUpperCase();
    for (const row of sheet.rows) {
        const cell = row.cells.find((c) => c.address.toUpperCase() === upper);
        if (cell) return cell;
    }
    return undefined;
}

export function getCellByRowCol(
    rowCells: SpreadsheetCell[],
    colLetter?: string | null
): SpreadsheetCell | undefined {
    if (!colLetter) return undefined;
    const upper = colLetter.trim().toUpperCase();
    return rowCells.find((c) => c.columnLetter.toUpperCase() === upper);
}

export function parseNumberFromCell(cell?: SpreadsheetCell): number | null {
    if (!cell) return null;
    if (cell.numericValue !== null && cell.numericValue !== undefined && !Number.isNaN(cell.numericValue)) {
        return cell.numericValue;
    }
    const raw = (cell.textValue || cell.formattedValue || '').trim();
    if (!raw) return null;
    const cleaned = raw.replace(/R\$/gi, '').replace(/%/g, '').replace(/\s/g, '');
    if (!cleaned) return null;

    // Handle Brazilian number format vs dot decimal
    const normalized =
        cleaned.includes(',') && cleaned.includes('.')
            ? cleaned.replace(/\./g, '').replace(',', '.')
            : cleaned.includes(',')
                ? cleaned.replace(',', '.')
                : cleaned;

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
}

export function extractPercentageFromCell(cell?: SpreadsheetCell): number | null {
    const num = parseNumberFromCell(cell);
    if (num === null) return null;
    const pct = cell?.isPercentage || num <= 2 ? num * 100 : num;
    return Number(Math.max(0, pct).toFixed(2));
}

export function normalizeProductUnitAndQty(
    qty: number,
    rawUnit?: string | null
): { unit: ProductUnitOption; packageQuantity: number } {
    const norm = normalizeSpreadsheetName(rawUnit || '');
    if (norm === 'kg' || norm === 'quilo' || norm === 'quilos' || norm === 'kilo') {
        return { unit: 'g', packageQuantity: Math.max(1, Math.round(qty * 1000)) };
    }
    if (norm === 'l' || norm === 'litro' || norm === 'litros' || norm === 'lt') {
        return { unit: 'ml', packageQuantity: Math.max(1, Math.round(qty * 1000)) };
    }
    if (norm === 'g' || norm === 'gr' || norm === 'grama' || norm === 'gramas') {
        return { unit: 'g', packageQuantity: Math.max(1, Math.round(qty)) };
    }
    if (norm === 'ml') {
        return { unit: 'ml', packageQuantity: Math.max(1, Math.round(qty)) };
    }
    if (
        norm === 'un' ||
        norm === 'und' ||
        norm === 'unid' ||
        norm === 'unidade' ||
        norm === 'unidades' ||
        norm === 'pc' ||
        norm === 'pct'
    ) {
        return { unit: 'un', packageQuantity: Math.max(1, Math.round(qty)) };
    }
    return {
        unit: qty === 1 ? 'un' : 'g',
        packageQuantity: Math.max(1, Math.round(qty)),
    };
}

export function extractProductsFromSheet(
    sheet: SpreadsheetSheet | undefined,
    mapping: SpreadsheetProductsMapping,
    existingProductNames: Set<string>,
    unitInferenceMode: 'auto' | ProductUnitOption = 'auto'
): DraftImportProduct[] {
    if (!sheet || !mapping.nameColumn) return [];

    const drafts: DraftImportProduct[] = [];
    const seenKeys = new Set<string>();

    for (const row of sheet.rows) {
        if (row.rowNumber < (mapping.startRow || 1)) continue;

        const nameCell = getCellByRowCol(row.cells, mapping.nameColumn);
        const name = (nameCell?.textValue || nameCell?.formattedValue || '').trim();
        if (!name) continue;

        const key = normalizeSpreadsheetName(name);
        if (!key || seenKeys.has(key)) continue;

        const qtyNum = parseNumberFromCell(getCellByRowCol(row.cells, mapping.packageQuantityColumn));
        const priceNum = parseNumberFromCell(getCellByRowCol(row.cells, mapping.priceColumn));

        // Skip descriptive header lines if neither quantity nor price looks numeric
        if (qtyNum === null && priceNum === null) continue;

        seenKeys.add(key);
        const rawQty = Math.max(0.001, qtyNum ?? 1);
        const price = Math.max(0, Number((priceNum ?? 0).toFixed(2)));

        const unitCell = getCellByRowCol(row.cells, mapping.unitColumn);
        const rawUnit = unitCell?.textValue || unitCell?.formattedValue;
        const normalized = normalizeProductUnitAndQty(rawQty, rawUnit);
        const unit =
            unitInferenceMode !== 'auto' && !rawUnit ? unitInferenceMode : normalized.unit;
        const packageQuantity = normalized.packageQuantity;

        const supplierCell = getCellByRowCol(row.cells, mapping.supplierColumn);
        const supplier = (supplierCell?.textValue || supplierCell?.formattedValue || '').trim();

        drafts.push({
            localId: `prod-${sheet.name}-${row.rowNumber}-${drafts.length}`,
            name,
            packageQuantity,
            price,
            unit,
            unitWeightGrams: null,
            supplier: supplier || null,
            isDuplicate: existingProductNames.has(key),
        });
    }

    return drafts;
}

export interface RecipeManualFallbacks {
    fixedCostsPercentage: number;
    profitPercentage: number;
    yield: number;
    cardFeePercentage: number;
    platformFeePercentage: number;
    category: string;
}

export function extractRecipesFromSheets(
    sheets: SpreadsheetSheet[],
    mapping: SpreadsheetRecipesMapping,
    fallbacks: RecipeManualFallbacks,
    knownProductKeys: Set<string>,
    existingRecipeKeys: Set<string>
): DraftImportRecipe[] {
    const selectedSet = new Set(mapping.sheetNames);
    const result: DraftImportRecipe[] = [];

    for (const sheet of sheets) {
        if (!selectedSet.has(sheet.name)) continue;

        const nameFromCell = !mapping.useSheetNameAsRecipeName
            ? (getCellAt(sheet, mapping.nameCell)?.textValue ||
                  getCellAt(sheet, mapping.nameCell)?.formattedValue ||
                  '')
                  .trim()
            : '';

        const recipeName = nameFromCell || sheet.name.trim();
        if (!recipeName) continue;

        const categoryCellText = (
            getCellAt(sheet, mapping.categoryCell)?.textValue ||
            getCellAt(sheet, mapping.categoryCell)?.formattedValue ||
            ''
        ).trim();

        const descCellText = (
            getCellAt(sheet, mapping.descriptionCell)?.textValue ||
            getCellAt(sheet, mapping.descriptionCell)?.formattedValue ||
            ''
        ).trim();

        const fixedCostsPct =
            extractPercentageFromCell(getCellAt(sheet, mapping.fixedCostsCell)) ??
            fallbacks.fixedCostsPercentage;

        const profitPct =
            extractPercentageFromCell(getCellAt(sheet, mapping.profitCell)) ??
            fallbacks.profitPercentage;

        const yieldRaw = parseNumberFromCell(getCellAt(sheet, mapping.yieldCell));
        const recipeYield =
            yieldRaw !== null && yieldRaw >= 1 ? Number(yieldRaw.toFixed(2)) : fallbacks.yield;

        const cardFeeRaw = extractPercentageFromCell(getCellAt(sheet, mapping.cardFeeCell));
        const cardFeePct =
            cardFeeRaw !== null && cardFeeRaw < 100 ? cardFeeRaw : fallbacks.cardFeePercentage;

        const platformFeeRaw = extractPercentageFromCell(
            getCellAt(sheet, mapping.platformFeeCell)
        );
        const platformFeePct =
            platformFeeRaw !== null && platformFeeRaw < 100
                ? platformFeeRaw
                : fallbacks.platformFeePercentage;

        // Collect & sum repeated ingredients
        const startRow = mapping.ingredientsStartRow || 1;
        const endRow = mapping.ingredientsEndRow || Number.MAX_SAFE_INTEGER;
        const groupedIngredients = new Map<
            string,
            { productName: string; quantityUsed: number; occurrences: number }
        >();

        if (mapping.ingredientNameColumn && mapping.ingredientQuantityColumn) {
            for (const row of sheet.rows) {
                if (row.rowNumber < startRow || row.rowNumber > endRow) continue;

                const ingNameCell = getCellByRowCol(row.cells, mapping.ingredientNameColumn);
                const ingQtyCell = getCellByRowCol(row.cells, mapping.ingredientQuantityColumn);

                const ingName = (ingNameCell?.textValue || ingNameCell?.formattedValue || '').trim();
                if (!ingName) continue;

                const ingQty = parseNumberFromCell(ingQtyCell);
                if (ingQty === null || ingQty <= 0) continue;

                const ingKey = normalizeSpreadsheetName(ingName);
                if (!ingKey) continue;

                const existing = groupedIngredients.get(ingKey);
                if (existing) {
                    existing.quantityUsed = Number((existing.quantityUsed + ingQty).toFixed(4));
                    existing.occurrences += 1;
                } else {
                    groupedIngredients.set(ingKey, {
                        productName: ingName,
                        quantityUsed: Number(ingQty.toFixed(4)),
                        occurrences: 1,
                    });
                }
            }
        }

        const ingredients: DraftRecipeIngredient[] = Array.from(groupedIngredients.entries()).map(
            ([ingKey, item], idx) => ({
                localId: `ing-${sheet.name}-${idx}`,
                productName: item.productName,
                quantityUsed: item.quantityUsed,
                occurrences: item.occurrences,
                isMissingProduct: !knownProductKeys.has(ingKey),
            })
        );

        result.push({
            localId: `rec-${sheet.name}-${result.length}`,
            sourceSheetName: sheet.name,
            name: recipeName,
            description: descCellText,
            category: categoryCellText || fallbacks.category,
            yield: Math.max(1, recipeYield),
            fixedCostsPercentage: Math.max(0, fixedCostsPct),
            variableCostsPercentage: 0,
            profitPercentage: Math.max(0, profitPct),
            cardFeePercentage: Math.max(0, Math.min(99.99, cardFeePct)),
            platformFeePercentage: Math.max(0, Math.min(99.99, platformFeePct)),
            showInCatalog: true,
            isDuplicate: existingRecipeKeys.has(normalizeSpreadsheetName(recipeName)),
            ingredients,
        });
    }

    return result;
}
