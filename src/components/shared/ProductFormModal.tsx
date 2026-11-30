import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CopyPlus,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLogistics, type InitialWarrantyInput } from '../../context/LogisticsContext';
import {
  calculateProductPricingMetrics,
  generateProductCode,
  hasDuplicateProductSku,
} from '../../lib/calculations/inventory';
import { formatINR, formatNumberIN } from '../../lib/formatters/currency';
import { cn } from '../../lib/utils';
import { STANDARD_PRODUCT_CATEGORIES, type ProductSKU } from '../../types/logistics';

interface PackPreset {
  id: string;
  label: string;
  packSize: string;
  bottlesPerCase: number;
  category: string;
  buyCaseRate: number;
  sellCaseRate: number;
  mrpPerBottle: number;
}

const PACK_PRESETS: PackPreset[] = [
  {
    id: '250-pet',
    label: '250ml PET · 24',
    packSize: '250ml PET',
    bottlesPerCase: 24,
    category: 'Sparkling Soft Drinks',
    buyCaseRate: 396,
    sellCaseRate: 456,
    mrpPerBottle: 20,
  },
  {
    id: '600-pet',
    label: '600ml PET · 24',
    packSize: '600ml PET',
    bottlesPerCase: 24,
    category: 'Sparkling Soft Drinks',
    buyCaseRate: 744,
    sellCaseRate: 840,
    mrpPerBottle: 40,
  },
  {
    id: '1250-pet',
    label: '1.25L PET · 12',
    packSize: '1.25L PET',
    bottlesPerCase: 12,
    category: 'Sparkling Soft Drinks',
    buyCaseRate: 660,
    sellCaseRate: 744,
    mrpPerBottle: 70,
  },
  {
    id: '2250-pet',
    label: '2.25L PET · 9',
    packSize: '2.25L PET',
    bottlesPerCase: 9,
    category: 'Sparkling Soft Drinks',
    buyCaseRate: 756,
    sellCaseRate: 846,
    mrpPerBottle: 100,
  },
  {
    id: '300-can',
    label: '300ml Can · 24',
    packSize: '300ml Can',
    bottlesPerCase: 24,
    category: 'Zero & Diet',
    buyCaseRate: 792,
    sellCaseRate: 888,
    mrpPerBottle: 40,
  },
  {
    id: '200-rgb',
    label: '200ml Glass · 24',
    packSize: '200ml Glass',
    bottlesPerCase: 24,
    category: 'Sparkling Soft Drinks',
    buyCaseRate: 264,
    sellCaseRate: 312,
    mrpPerBottle: 15,
  },
  {
    id: '160-tetra',
    label: '160ml Tetra · 27',
    packSize: '160ml Tetra',
    bottlesPerCase: 27,
    category: 'Juices & Fruit Drinks',
    buyCaseRate: 229,
    sellCaseRate: 256,
    mrpPerBottle: 10,
  },
  {
    id: '1000-water',
    label: '1L Water · 12',
    packSize: '1L PET',
    bottlesPerCase: 12,
    category: 'Hydration & Water',
    buyCaseRate: 144,
    sellCaseRate: 180,
    mrpPerBottle: 20,
  },
];

const QUICK_BRANDS = [
  'Coca-Cola',
  'Thums Up',
  'Sprite',
  'Fanta',
  'Limca',
  'Maaza',
  'Kinley',
];

const GST_OPTIONS = [0, 5, 12, 18, 28, 40];

const CUSTOM_CATEGORY_SENTINEL = '__custom__';

const productSchema = z.object({
  sku: z.string().trim().min(2, 'Enter a short product code (min 2 characters)'),
  name: z.string().trim().min(2, 'Enter the product name'),
  brand: z.string().trim().min(2, 'Enter the brand name'),
  category: z.string().trim().min(2, 'Select or enter a category'),
  packSize: z.string().trim().min(2, 'Enter bottle/pack size'),
  bottlesPerCase: z.number().int().min(1, 'At least 1 bottle per case').max(120),
  purchaseCaseRate: z.number().min(1, 'Buy price must be greater than 0'),
  sellingCaseRate: z.number().min(1, 'Sell price must be greater than 0'),
  openingCases: z.number().int().min(0, 'Cannot be negative'),
  openingLoose: z.number().int().min(0, 'Cannot be negative'),
  reorderLevelCases: z.number().int().min(1, 'Alert level must be at least 1'),
  barcode: z.string().trim().optional(),
  mrpPerBottle: z.number().min(0).optional(),
  gstPercent: z.number().min(0).max(100).optional(),
  supplierName: z.string().trim().optional(),
  storageLocation: z.string().trim().optional(),
  batchExpiryDate: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface BulkRowDraft {
  rowId: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  packSize: string;
  bottlesPerCase: number;
  purchaseCaseRate: number;
  sellingCaseRate: number;
  openingCases: number;
  openingLoose: number;
  reorderLevelCases: number;
  storageLocation: string;
}

function createEmptyBulkRow(index: number): BulkRowDraft {
  return {
    rowId: `bulk-row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    sku: '',
    name: '',
    brand: 'Coca-Cola',
    category: 'Sparkling Soft Drinks',
    packSize: '250ml PET',
    bottlesPerCase: 24,
    purchaseCaseRate: 396,
    sellingCaseRate: 456,
    openingCases: 10,
    openingLoose: 0,
    reorderLevelCases: 10,
    storageLocation: '',
  };
}

interface ProductFormModalProps {
  editingProduct: ProductSKU | null;
  onClose: () => void;
}

export function ProductFormModal({ editingProduct, onClose }: ProductFormModalProps) {
  const { products, addProduct, addProductsBatch, updateProduct } = useLogistics();

  const isEditing = Boolean(editingProduct);

  const leftPaneRef = useRef<HTMLDivElement | null>(null);
  const [entryMode, setEntryMode] = useState<'single' | 'bulk'>('single');
  const [rateEntryMode, setRateEntryMode] = useState<'case' | 'bottle'>('case');
  const [activePresetId, setActivePresetId] = useState<string>('250-pet');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryValue, setCustomCategoryValue] = useState('');
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Optional initial warranty tracking (single product add flow)
  const [trackWarranty, setTrackWarranty] = useState(false);
  const [warrantyBatchNo, setWarrantyBatchNo] = useState('');
  const [warrantyLocation, setWarrantyLocation] = useState('Main Warehouse');
  const [warrantyStartDate, setWarrantyStartDate] = useState('2026-11-30');
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState('2027-05-30');

  // Bottle-rate editor sync state
  const [buyBottleInput, setBuyBottleInput] = useState<number>(16.5);
  const [sellBottleInput, setSellBottleInput] = useState<number>(19);

  // Bulk rows state
  const [bulkRows, setBulkRows] = useState<BulkRowDraft[]>(() => [
    createEmptyBulkRow(1),
    createEmptyBulkRow(2),
    createEmptyBulkRow(3),
  ]);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const existingCategories = useMemo(() => {
    const merged = new Set<string>(STANDARD_PRODUCT_CATEGORIES);
    for (const p of products) {
      if (p.category?.trim()) merged.add(p.category.trim());
    }
    return Array.from(merged);
  }, [products]);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: '',
      name: '',
      brand: 'Coca-Cola',
      category: 'Sparkling Soft Drinks',
      packSize: '250ml PET',
      bottlesPerCase: 24,
      purchaseCaseRate: 396,
      sellingCaseRate: 456,
      openingCases: 10,
      openingLoose: 0,
      reorderLevelCases: 10,
      barcode: '',
      mrpPerBottle: 20,
      gstPercent: 28,
      supplierName: '',
      storageLocation: '',
      batchExpiryDate: '',
      notes: '',
    },
  });

  useEffect(() => {
    setSavedBanner(null);
    setBulkError(null);
    setRateEntryMode('case');

    if (editingProduct) {
      setEntryMode('single');
      setTrackWarranty(false);
      const isKnownCat = existingCategories.includes(editingProduct.category);
      setIsCustomCategory(!isKnownCat);
      setCustomCategoryValue(isKnownCat ? '' : editingProduct.category);
      const hasExtended = Boolean(
        editingProduct.barcode ||
          editingProduct.mrpPerBottle ||
          editingProduct.gstPercent ||
          editingProduct.supplierName ||
          editingProduct.storageLocation ||
          editingProduct.batchExpiryDate ||
          editingProduct.notes,
      );
      setShowOptionalDetails(hasExtended);
      setBuyBottleInput(editingProduct.purchaseLooseRate);
      setSellBottleInput(editingProduct.sellingLooseRate);

      form.reset({
        sku: editingProduct.sku,
        name: editingProduct.name,
        brand: editingProduct.brand,
        category: editingProduct.category,
        packSize: editingProduct.packSize,
        bottlesPerCase: editingProduct.bottlesPerCase,
        purchaseCaseRate: editingProduct.purchaseCaseRate,
        sellingCaseRate: editingProduct.sellingCaseRate,
        openingCases: editingProduct.openingCases,
        openingLoose: editingProduct.openingLoose,
        reorderLevelCases: editingProduct.reorderLevelCases,
        barcode: editingProduct.barcode ?? '',
        mrpPerBottle: editingProduct.mrpPerBottle ?? 0,
        gstPercent: editingProduct.gstPercent ?? 28,
        supplierName: editingProduct.supplierName ?? '',
        storageLocation: editingProduct.storageLocation ?? '',
        batchExpiryDate: editingProduct.batchExpiryDate ?? '',
        notes: editingProduct.notes ?? '',
      });
      return;
    }

    setEntryMode('single');
    setIsCustomCategory(false);
    setCustomCategoryValue('');
    setShowOptionalDetails(false);
    setTrackWarranty(false);
    setActivePresetId('250-pet');
    setBuyBottleInput(16.5);
    setSellBottleInput(19);
    setWarrantyBatchNo('');
    setWarrantyLocation('Main Warehouse');
    setWarrantyStartDate('2026-11-30');
    setWarrantyExpiryDate('2027-05-30');
    setBulkRows([createEmptyBulkRow(1), createEmptyBulkRow(2), createEmptyBulkRow(3)]);

    form.reset({
      sku: '',
      name: '',
      brand: 'Coca-Cola',
      category: 'Sparkling Soft Drinks',
      packSize: '250ml PET',
      bottlesPerCase: 24,
      purchaseCaseRate: 396,
      sellingCaseRate: 456,
      openingCases: 10,
      openingLoose: 0,
      reorderLevelCases: 10,
      barcode: '',
      mrpPerBottle: 20,
      gstPercent: 28,
      supplierName: '',
      storageLocation: '',
      batchExpiryDate: '',
      notes: '',
    });
    // Only re-initialize when switching between Add mode and a specific Edit product
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingProduct?.id]);

  const watchedSku = form.watch('sku');
  const watchedName = form.watch('name');
  const watchedBrand = form.watch('brand');
  const watchedCategory = form.watch('category');
  const watchedPackSize = form.watch('packSize');
  const watchedBpc = Number(form.watch('bottlesPerCase')) || 24;
  const watchedBuyCase = Number(form.watch('purchaseCaseRate')) || 0;
  const watchedSellCase = Number(form.watch('sellingCaseRate')) || 0;
  const watchedOpenCases = Number(form.watch('openingCases')) || 0;
  const watchedOpenLoose = Number(form.watch('openingLoose')) || 0;
  const watchedMrp = Number(form.watch('mrpPerBottle')) || 0;
  const watchedGst = Number(form.watch('gstPercent')) || 0;
  const watchedSupplier = form.watch('supplierName');
  const watchedLocation = form.watch('storageLocation');
  const watchedExpiry = form.watch('batchExpiryDate');

  const isDuplicateSku = useMemo(
    () => hasDuplicateProductSku(watchedSku, products, editingProduct?.id),
    [watchedSku, products, editingProduct?.id],
  );

  const metrics = useMemo(
    () =>
      calculateProductPricingMetrics({
        bottlesPerCase: watchedBpc,
        purchaseCaseRate: watchedBuyCase,
        sellingCaseRate: watchedSellCase,
        openingCases: watchedOpenCases,
        openingLoose: watchedOpenLoose,
        mrpPerBottle: watchedMrp > 0 ? watchedMrp : undefined,
      }),
    [watchedBpc, watchedBuyCase, watchedSellCase, watchedOpenCases, watchedOpenLoose, watchedMrp],
  );

  const handleApplyPreset = (preset: PackPreset) => {
    setActivePresetId(preset.id);
    form.setValue('packSize', preset.packSize, { shouldValidate: true });
    form.setValue('bottlesPerCase', preset.bottlesPerCase, { shouldValidate: true });
    form.setValue('category', preset.category, { shouldValidate: true });
    setIsCustomCategory(false);
    form.setValue('purchaseCaseRate', preset.buyCaseRate, { shouldValidate: true });
    form.setValue('sellingCaseRate', preset.sellCaseRate, { shouldValidate: true });
    form.setValue('mrpPerBottle', preset.mrpPerBottle);
    setBuyBottleInput(Math.round((preset.buyCaseRate / preset.bottlesPerCase) * 100) / 100);
    setSellBottleInput(Math.round((preset.sellCaseRate / preset.bottlesPerCase) * 100) / 100);
  };

  const handleAutoGenerateSku = () => {
    const existingSkus = products.map((p) => p.sku);
    const code = generateProductCode(watchedBrand, watchedName, watchedPackSize, existingSkus);
    form.setValue('sku', code, { shouldValidate: true });
  };

  const handleSwitchRateMode = (mode: 'case' | 'bottle') => {
    setRateEntryMode(mode);
    const safeBpc = Math.max(1, watchedBpc);
    setBuyBottleInput(Math.round((watchedBuyCase / safeBpc) * 100) / 100);
    setSellBottleInput(Math.round((watchedSellCase / safeBpc) * 100) / 100);
  };

  const handleBottleRateChange = (kind: 'buy' | 'sell', rawVal: number) => {
    const val = Number.isFinite(rawVal) && rawVal >= 0 ? rawVal : 0;
    const safeBpc = Math.max(1, watchedBpc);
    if (kind === 'buy') {
      setBuyBottleInput(val);
      form.setValue('purchaseCaseRate', Math.round(val * safeBpc * 100) / 100, {
        shouldValidate: true,
      });
    } else {
      setSellBottleInput(val);
      form.setValue('sellingCaseRate', Math.round(val * safeBpc * 100) / 100, {
        shouldValidate: true,
      });
    }
  };

  const buildPayload = (values: ProductFormValues): Omit<ProductSKU, 'id'> => {
    const resolvedCategory = isCustomCategory
      ? customCategoryValue.trim() || 'Sparkling Soft Drinks'
      : values.category.trim();

    return {
      sku: values.sku.trim().toUpperCase(),
      name: values.name.trim(),
      brand: values.brand.trim(),
      category: resolvedCategory,
      packSize: values.packSize.trim(),
      bottlesPerCase: values.bottlesPerCase,
      purchaseCaseRate: values.purchaseCaseRate,
      purchaseLooseRate: Number((values.purchaseCaseRate / values.bottlesPerCase).toFixed(2)),
      sellingCaseRate: values.sellingCaseRate,
      sellingLooseRate: Number((values.sellingCaseRate / values.bottlesPerCase).toFixed(2)),
      openingCases: values.openingCases,
      openingLoose: values.openingLoose,
      reorderLevelCases: values.reorderLevelCases,
      isActive: true,
      barcode: values.barcode?.trim() || undefined,
      mrpPerBottle: values.mrpPerBottle && values.mrpPerBottle > 0 ? values.mrpPerBottle : undefined,
      gstPercent:
        values.gstPercent !== undefined && Number.isFinite(values.gstPercent)
          ? values.gstPercent
          : undefined,
      supplierName: values.supplierName?.trim() || undefined,
      storageLocation: values.storageLocation?.trim() || undefined,
      batchExpiryDate: values.batchExpiryDate?.trim() || undefined,
      notes: values.notes?.trim() || undefined,
    };
  };

  const submitSingle = (values: ProductFormValues, keepOpenAfterSave: boolean) => {
    if (isDuplicateSku) {
      form.setError('sku', { message: 'This product code already exists. Use a unique code or click Auto.' });
      return;
    }
    if (isCustomCategory && customCategoryValue.trim().length < 2) {
      form.setError('category', { message: 'Enter a custom category name' });
      return;
    }

    const payload = buildPayload(values);

    if (editingProduct) {
      updateProduct(editingProduct.id, payload);
      onClose();
      return;
    }

    let warrantyInput: InitialWarrantyInput | undefined;
    if (trackWarranty) {
      warrantyInput = {
        serialOrBatchNo:
          warrantyBatchNo.trim() || `BATCH-${payload.sku.slice(0, 8)}-${new Date().getFullYear()}`,
        customerOrLocation: warrantyLocation.trim() || payload.storageLocation || 'Main Warehouse',
        startDate: warrantyStartDate || '2026-11-30',
        expiryDate: warrantyExpiryDate || '2027-05-30',
        casesCovered: payload.openingCases,
        bottlesCovered: payload.openingLoose,
        notes: payload.batchExpiryDate ? `Batch expiry: ${payload.batchExpiryDate}` : undefined,
      };
    }

    addProduct(payload, warrantyInput);

    if (keepOpenAfterSave) {
      setSavedBanner(`Saved "${payload.name}" (${payload.sku}). Ready to add the next product.`);
      form.reset({
        ...values,
        sku: '',
        name: '',
        barcode: '',
        batchExpiryDate: '',
        notes: '',
      });
      setWarrantyBatchNo('');
      setTrackWarranty(false);
      leftPaneRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onClose();
    }
  };

  // Bulk helpers
  const bulkSummary = useMemo(() => {
    const filled = bulkRows.filter((r) => r.name.trim().length > 0 || r.sku.trim().length > 0);
    const totalOpeningValue = filled.reduce((sum, r) => {
      const m = calculateProductPricingMetrics({
        bottlesPerCase: r.bottlesPerCase,
        purchaseCaseRate: r.purchaseCaseRate,
        sellingCaseRate: r.sellingCaseRate,
        openingCases: r.openingCases,
        openingLoose: r.openingLoose,
      });
      return sum + m.openingStockValue;
    }, 0);
    return {
      filledCount: filled.length,
      totalOpeningValue,
    };
  }, [bulkRows]);

  const updateBulkRow = <K extends keyof BulkRowDraft>(
    rowId: string,
    field: K,
    value: BulkRowDraft[K],
  ) => {
    setBulkError(null);
    setBulkRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, [field]: value } : r)));
  };

  const handleAutoSkuBulkRow = (rowId: string) => {
    const existingSkus = [
      ...products.map((p) => p.sku),
      ...bulkRows.filter((r) => r.rowId !== rowId && r.sku.trim()).map((r) => r.sku),
    ];
    setBulkRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        return {
          ...r,
          sku: generateProductCode(r.brand, r.name, r.packSize, existingSkus),
        };
      }),
    );
  };

  const handleApplyPresetToBulkRow = (rowId: string, presetId: string) => {
    const preset = PACK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setBulkRows((prev) =>
      prev.map((r) =>
        r.rowId === rowId
          ? {
              ...r,
              packSize: preset.packSize,
              bottlesPerCase: preset.bottlesPerCase,
              category: preset.category,
              purchaseCaseRate: preset.buyCaseRate,
              sellingCaseRate: preset.sellCaseRate,
            }
          : r,
      ),
    );
  };

  const handleSaveBulk = () => {
    const filled = bulkRows.filter((r) => r.name.trim().length > 0 || r.sku.trim().length > 0);
    if (filled.length === 0) {
      setBulkError('Enter at least one product name before saving.');
      return;
    }

    const usedSkus = new Set(products.map((p) => p.sku.trim().toUpperCase()));
    const prepared: Array<{ product: Omit<ProductSKU, 'id'> }> = [];

    for (let i = 0; i < filled.length; i += 1) {
      const r = filled[i];
      if (r.name.trim().length < 2) {
        setBulkError(`Row ${i + 1}: Please enter a valid product name.`);
        return;
      }
      let code = r.sku.trim().toUpperCase();
      if (!code) {
        code = generateProductCode(r.brand, r.name, r.packSize, Array.from(usedSkus));
      } else if (usedSkus.has(code)) {
        setBulkError(`Row ${i + 1}: Product code "${code}" already exists or is duplicated.`);
        return;
      }
      usedSkus.add(code);

      const bpc = Math.max(1, Math.floor(r.bottlesPerCase || 24));
      const buyCase = Math.max(1, Number(r.purchaseCaseRate || 1));
      const sellCase = Math.max(1, Number(r.sellingCaseRate || 1));

      prepared.push({
        product: {
          sku: code,
          name: r.name.trim(),
          brand: r.brand.trim() || 'Coca-Cola',
          category: r.category.trim() || 'Sparkling Soft Drinks',
          packSize: r.packSize.trim() || 'Standard Pack',
          bottlesPerCase: bpc,
          purchaseCaseRate: buyCase,
          purchaseLooseRate: Number((buyCase / bpc).toFixed(2)),
          sellingCaseRate: sellCase,
          sellingLooseRate: Number((sellCase / bpc).toFixed(2)),
          openingCases: Math.max(0, Math.floor(r.openingCases || 0)),
          openingLoose: Math.max(0, Math.floor(r.openingLoose || 0)),
          reorderLevelCases: Math.max(1, Math.floor(r.reorderLevelCases || 10)),
          isActive: true,
          storageLocation: r.storageLocation.trim() || undefined,
        },
      });
    }

    addProductsBatch(prepared);
    onClose();
  };

  const marginTone =
    metrics.profitMarginPercent >= 12
      ? { label: 'Healthy Margin', textClass: 'text-[#16A34A] dark:text-emerald-400' }
      : metrics.profitMarginPercent > 0
        ? { label: 'Low Margin', textClass: 'text-[#D97706] dark:text-amber-400' }
        : { label: 'Below Cost', textClass: 'text-[#DC2626] dark:text-rose-400' };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-base font-semibold text-[#111827] dark:text-slate-100">
            {isEditing ? `Edit Product: ${editingProduct?.name}` : 'Add New Products'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            {isEditing
              ? 'Update prices, stock details, or storage info below'
              : 'Use quick pack presets, calculate bottle profit live, or add multiple products together'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!isEditing && (
            <div
              className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700"
              role="tablist"
              aria-label="Product entry mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={entryMode === 'single'}
                onClick={() => setEntryMode('single')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  entryMode === 'single'
                    ? 'bg-[#172554] text-white dark:bg-[#2563EB]'
                    : 'text-[#64748B] dark:text-slate-300 hover:text-[#111827]',
                )}
              >
                Single Product
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={entryMode === 'bulk'}
                onClick={() => setEntryMode('bulk')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5',
                  entryMode === 'bulk'
                    ? 'bg-[#172554] text-white dark:bg-[#2563EB]'
                    : 'text-[#64748B] dark:text-slate-300 hover:text-[#111827]',
                )}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Quick Add Multiple</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {entryMode === 'single' ? (
        <form
          onSubmit={form.handleSubmit((values) => submitSingle(values, false))}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-slate-800">
            {/* Left Column: Structured Inputs */}
            <div ref={leftPaneRef} className="lg:col-span-7 lg:overflow-y-auto p-5 space-y-3.5">
              {savedBanner && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs text-[#16A34A] dark:text-emerald-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{savedBanner}</span>
                </div>
              )}

              {/* 1. Quick Pack Presets */}
              {!isEditing && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-[#111827] dark:text-slate-200">
                      Quick Pack Presets (Optional)
                    </span>
                    <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                      Click to auto-fill pack size &amp; bottles/case
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PACK_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0',
                          activePresetId === preset.id
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-blue-300'
                            : 'bg-[#F8FAFC] dark:bg-slate-800/70 border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:border-[#2563EB]/50',
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. Product Identity */}
              <div className="space-y-2.5 pt-2.5 border-t border-[#E2E8F0]/70 dark:border-slate-800">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="prod-brand"
                      className="text-xs font-medium text-[#111827] dark:text-slate-200"
                    >
                      Brand
                    </label>
                    <div className="flex flex-wrap items-center gap-1">
                      {QUICK_BRANDS.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => form.setValue('brand', b, { shouldValidate: true })}
                          className={cn(
                            'px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0',
                            watchedBrand.trim().toLowerCase() === b.toLowerCase()
                              ? 'bg-[#172554] text-white dark:bg-[#2563EB]'
                              : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800',
                          )}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="prod-brand"
                    type="text"
                    placeholder="e.g. Coca-Cola"
                    {...form.register('brand')}
                    className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  {form.formState.errors.brand && (
                    <p className="text-xs text-[#DC2626] mt-1">
                      {form.formState.errors.brand.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prod-name"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Product Name
                    </label>
                    <input
                      id="prod-name"
                      type="text"
                      placeholder="e.g. Coca-Cola 600ml Bottle"
                      {...form.register('name')}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    {form.formState.errors.name && (
                      <p className="text-xs text-[#DC2626] mt-1">
                        {form.formState.errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="prod-pack"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Pack Size
                    </label>
                    <input
                      id="prod-pack"
                      type="text"
                      placeholder="600ml PET"
                      {...form.register('packSize')}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="prod-sku"
                        className="text-xs font-medium text-[#111827] dark:text-slate-200"
                      >
                        Product Code (SKU)
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoGenerateSku}
                        className="text-[11px] font-semibold text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>Auto Code</span>
                      </button>
                    </div>
                    <input
                      id="prod-sku"
                      type="text"
                      placeholder="CC-600ML-PET"
                      {...form.register('sku')}
                      className={cn(
                        'w-full h-[38px] px-3 rounded-xl border bg-white dark:bg-slate-800 text-sm font-mono-tabular uppercase text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2',
                        isDuplicateSku
                          ? 'border-[#DC2626] focus:ring-[#DC2626]'
                          : 'border-[#E2E8F0] dark:border-slate-700 focus:ring-[#2563EB]',
                      )}
                    />
                    {isDuplicateSku ? (
                      <p className="text-xs text-[#DC2626] mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Code already exists in your catalog</span>
                      </p>
                    ) : form.formState.errors.sku ? (
                      <p className="text-xs text-[#DC2626] mt-1">
                        {form.formState.errors.sku.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="prod-cat"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Category
                    </label>
                    <select
                      id="prod-cat"
                      value={isCustomCategory ? CUSTOM_CATEGORY_SENTINEL : watchedCategory}
                      onChange={(e) => {
                        if (e.target.value === CUSTOM_CATEGORY_SENTINEL) {
                          setIsCustomCategory(true);
                          form.setValue('category', customCategoryValue || 'Custom');
                        } else {
                          setIsCustomCategory(false);
                          form.setValue('category', e.target.value, { shouldValidate: true });
                        }
                      }}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    >
                      {existingCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      <option value={CUSTOM_CATEGORY_SENTINEL}>+ Custom Category...</option>
                    </select>
                    {isCustomCategory && (
                      <input
                        type="text"
                        value={customCategoryValue}
                        onChange={(e) => {
                          setCustomCategoryValue(e.target.value);
                          form.setValue('category', e.target.value, { shouldValidate: true });
                        }}
                        placeholder="Enter new category name"
                        aria-label="Custom category name"
                        className="mt-2 w-full h-[36px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Pricing & Case Configuration */}
              <div className="space-y-2.5 pt-2.5 border-t border-[#E2E8F0]/70 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111827] dark:text-slate-200">
                    Case Packing &amp; Rates
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => handleSwitchRateMode('case')}
                      className={cn(
                        'px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0',
                        rateEntryMode === 'case'
                          ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                          : 'text-[#64748B] dark:text-slate-400',
                      )}
                    >
                      Enter by Case
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchRateMode('bottle')}
                      className={cn(
                        'px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0',
                        rateEntryMode === 'bottle'
                          ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-xs'
                          : 'text-[#64748B] dark:text-slate-400',
                      )}
                    >
                      Enter by Bottle
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="prod-bpc"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Bottles / Case
                    </label>
                    <input
                      id="prod-bpc"
                      type="number"
                      min={1}
                      max={120}
                      {...form.register('bottlesPerCase', { valueAsNumber: true })}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>

                  {rateEntryMode === 'case' ? (
                    <>
                      <div>
                        <label
                          htmlFor="prod-pr"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Buy / Case (₹)
                        </label>
                        <input
                          id="prod-pr"
                          type="number"
                          step="0.01"
                          min={1}
                          {...form.register('purchaseCaseRate', { valueAsNumber: true })}
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-sr"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Sell / Case (₹)
                        </label>
                        <input
                          id="prod-sr"
                          type="number"
                          step="0.01"
                          min={1}
                          {...form.register('sellingCaseRate', { valueAsNumber: true })}
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label
                          htmlFor="prod-buy-btl"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Buy / Bottle (₹)
                        </label>
                        <input
                          id="prod-buy-btl"
                          type="number"
                          step="0.01"
                          min={0.5}
                          value={buyBottleInput}
                          onChange={(e) => handleBottleRateChange('buy', Number(e.target.value))}
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-sell-btl"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Sell / Bottle (₹)
                        </label>
                        <input
                          id="prod-sell-btl"
                          type="number"
                          step="0.01"
                          min={0.5}
                          value={sellBottleInput}
                          onChange={(e) => handleBottleRateChange('sell', Number(e.target.value))}
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="prod-mrp"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      MRP per Bottle (₹, Optional)
                    </label>
                    <input
                      id="prod-mrp"
                      type="number"
                      step="0.5"
                      min={0}
                      placeholder="e.g. 20"
                      {...form.register('mrpPerBottle', {
                        setValueAs: (v) =>
                          v === '' || v === null || Number.isNaN(Number(v)) ? undefined : Number(v),
                      })}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prod-gst"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      GST Tax Rate (%)
                    </label>
                    <select
                      id="prod-gst"
                      {...form.register('gstPercent', {
                        setValueAs: (v) =>
                          v === '' || v === null || Number.isNaN(Number(v)) ? undefined : Number(v),
                      })}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    >
                      {GST_OPTIONS.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate}% GST
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 4. Starting Stock & Alert */}
              <div className="space-y-2 pt-2.5 border-t border-[#E2E8F0]/70 dark:border-slate-800">
                <span className="block text-xs font-semibold text-[#111827] dark:text-slate-200">
                  Starting Stock &amp; Low-Stock Alert
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="prod-oc"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Starting Cases
                    </label>
                    <input
                      id="prod-oc"
                      type="number"
                      min={0}
                      {...form.register('openingCases', { valueAsNumber: true })}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prod-ol"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Loose Bottles
                    </label>
                    <input
                      id="prod-ol"
                      type="number"
                      min={0}
                      {...form.register('openingLoose', { valueAsNumber: true })}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prod-reorder"
                      className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                    >
                      Alert Below (Cs)
                    </label>
                    <input
                      id="prod-reorder"
                      type="number"
                      min={1}
                      {...form.register('reorderLevelCases', { valueAsNumber: true })}
                      className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Optional Storage, Supplier & Batch Details */}
              <div className="pt-3 border-t border-[#E2E8F0]/70 dark:border-slate-800">
                <button
                  type="button"
                  aria-expanded={showOptionalDetails}
                  onClick={() => setShowOptionalDetails((prev) => !prev)}
                  className="w-full flex items-center justify-between py-1.5 text-xs font-semibold text-[#172554] dark:text-blue-300 hover:opacity-80 transition-opacity"
                >
                  <span>Supplier, Storage Bay, Barcode &amp; Expiry (Optional)</span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 transition-transform duration-150',
                      showOptionalDetails ? 'rotate-180' : '',
                    )}
                    aria-hidden="true"
                  />
                </button>

                {showOptionalDetails && (
                  <div className="mt-3 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="prod-barcode"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5"
                        >
                          Barcode / EAN
                        </label>
                        <input
                          id="prod-barcode"
                          type="text"
                          placeholder="e.g. 8901764012204"
                          {...form.register('barcode')}
                          className="w-full h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-supplier"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5"
                        >
                          Supplier / Bottler Name
                        </label>
                        <input
                          id="prod-supplier"
                          type="text"
                          placeholder="e.g. HCCB Plant"
                          {...form.register('supplierName')}
                          className="w-full h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="prod-location"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5"
                        >
                          Warehouse Bay / Rack
                        </label>
                        <input
                          id="prod-location"
                          type="text"
                          placeholder="e.g. Bay A · Rack 2"
                          {...form.register('storageLocation')}
                          className="w-full h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-expiry"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5"
                        >
                          Batch Expiry Date
                        </label>
                        <input
                          id="prod-expiry"
                          type="date"
                          {...form.register('batchExpiryDate')}
                          className="w-full h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="prod-notes"
                        className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1.5"
                      >
                        Product Notes
                      </label>
                      <input
                        id="prod-notes"
                        type="text"
                        placeholder="Handling or scheme notes"
                        {...form.register('notes')}
                        className="w-full h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 6. Optional Initial Warranty Registration */}
              {!isEditing && (
                <div className="pt-3 border-t border-[#E2E8F0]/70 dark:border-slate-800 space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={trackWarranty}
                      onChange={(e) => setTrackWarranty(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                    />
                    <span>
                      <span className="block text-xs font-semibold text-[#111827] dark:text-slate-200">
                        Track warranty for starting stock
                      </span>
                      <span className="block text-[11px] text-[#64748B] dark:text-slate-400">
                        Automatically creates a warranty record on your Warranties page
                      </span>
                    </span>
                  </label>

                  {trackWarranty && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label
                          htmlFor="prod-war-batch"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Batch or Serial No.
                        </label>
                        <input
                          id="prod-war-batch"
                          type="text"
                          value={warrantyBatchNo}
                          onChange={(e) => setWarrantyBatchNo(e.target.value)}
                          placeholder="Auto if blank"
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-[#111827] dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-war-loc"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Location / Customer
                        </label>
                        <input
                          id="prod-war-loc"
                          type="text"
                          value={warrantyLocation}
                          onChange={(e) => setWarrantyLocation(e.target.value)}
                          placeholder="Main Warehouse"
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-war-start"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Warranty Start Date
                        </label>
                        <input
                          id="prod-war-start"
                          type="date"
                          value={warrantyStartDate}
                          onChange={(e) => setWarrantyStartDate(e.target.value)}
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-[#111827] dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prod-war-end"
                          className="block text-xs font-medium text-[#111827] dark:text-slate-200 mb-1"
                        >
                          Warranty End Date
                        </label>
                        <input
                          id="prod-war-end"
                          type="date"
                          value={warrantyExpiryDate}
                          onChange={(e) => setWarrantyExpiryDate(e.target.value)}
                          className="w-full h-[38px] px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-[#111827] dark:text-slate-100"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Live Profit & Stock Summary Preview */}
            <div className="lg:col-span-5 lg:overflow-y-auto bg-[#F8FAFC] dark:bg-slate-900/60 p-5 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Live Product Summary
                </p>
                <h3 className="text-base font-bold text-[#172554] dark:text-white mt-1 break-words">
                  {watchedName.trim() || 'Untitled Beverage Product'}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 font-mono-tabular">
                  {(watchedSku || 'NO-CODE').toUpperCase()} · {watchedBrand || 'Brand'} ·{' '}
                  {watchedPackSize || 'Pack'}
                </p>
              </div>

              {/* Per-Bottle & Profit Breakdown */}
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827] dark:text-slate-200">
                    Unit &amp; Margin Preview
                  </span>
                  <span className={cn('text-xs font-semibold', marginTone.textClass)}>
                    {marginTone.label} · {metrics.profitMarginPercent.toFixed(1)}%
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Buy / Bottle</dt>
                    <dd className="text-sm font-bold font-mono-tabular text-[#111827] dark:text-white mt-0.5">
                      ₹{metrics.purchaseBottleRate.toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Sell / Bottle</dt>
                    <dd className="text-sm font-bold font-mono-tabular text-[#2563EB] dark:text-blue-400 mt-0.5">
                      ₹{metrics.sellingBottleRate.toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Profit / Case</dt>
                    <dd
                      className={cn(
                        'text-sm font-bold font-mono-tabular mt-0.5',
                        metrics.profitPerCase >= 0
                          ? 'text-[#16A34A] dark:text-emerald-400'
                          : 'text-[#DC2626] dark:text-rose-400',
                      )}
                    >
                      {formatINR(metrics.profitPerCase)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Profit / Bottle</dt>
                    <dd className="text-sm font-bold font-mono-tabular text-[#111827] dark:text-white mt-0.5">
                      ₹{metrics.profitPerBottle.toFixed(2)}
                    </dd>
                  </div>
                </dl>

                {metrics.mrpMarginPerBottle !== null && (
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 pt-1">
                    Retailer margin below MRP: ₹{metrics.mrpMarginPerBottle.toFixed(2)} / bottle (MRP ₹
                    {watchedMrp.toFixed(2)})
                  </p>
                )}
              </div>

              {/* Starting Stock Valuation */}
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
                <span className="block text-xs font-semibold text-[#111827] dark:text-slate-200">
                  Starting Stock Valuation
                </span>

                <dl className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-[#64748B] dark:text-slate-400">Total Starting Bottles</dt>
                    <dd className="font-semibold font-mono-tabular text-[#111827] dark:text-slate-100">
                      {formatNumberIN(metrics.totalStartingBottles)} btl ({watchedOpenCases} cs{' '}
                      {watchedOpenLoose} btl)
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#64748B] dark:text-slate-400">Opening Stock Value</dt>
                    <dd className="font-bold font-mono-tabular text-[#172554] dark:text-blue-300 text-sm">
                      {formatINR(metrics.openingStockValue)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#64748B] dark:text-slate-400">Potential Sales Value</dt>
                    <dd className="font-semibold font-mono-tabular text-[#111827] dark:text-slate-100">
                      {formatINR(metrics.potentialSalesValue)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#E2E8F0] dark:border-slate-700">
                    <dt className="text-[#64748B] dark:text-slate-400">Est. Gross Profit</dt>
                    <dd className="font-bold font-mono-tabular text-[#16A34A] dark:text-emerald-400">
                      {formatINR(metrics.estimatedGrossProfit)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Saved Metadata Recap */}
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <p>
                  Category:{' '}
                  <span className="text-[#111827] dark:text-slate-200 font-medium">
                    {isCustomCategory ? customCategoryValue || 'Custom' : watchedCategory}
                  </span>{' '}
                  · GST <span className="font-mono-tabular">{watchedGst}%</span>
                </p>
                {watchedSupplier && (
                  <p>
                    Supplier:{' '}
                    <span className="text-[#111827] dark:text-slate-200 font-medium">
                      {watchedSupplier}
                    </span>
                  </p>
                )}
                {watchedLocation && (
                  <p>
                    Storage:{' '}
                    <span className="text-[#111827] dark:text-slate-200 font-medium">
                      {watchedLocation}
                    </span>
                  </p>
                )}
                {watchedExpiry && (
                  <p>
                    Batch Expiry:{' '}
                    <span className="font-mono-tabular text-[#111827] dark:text-slate-200 font-medium">
                      {watchedExpiry}
                    </span>
                  </p>
                )}
                {!isEditing && trackWarranty && (
                  <p className="text-[#2563EB] dark:text-blue-400 font-medium flex items-center gap-1 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Warranty tracked until {warrantyExpiryDate} ({warrantyLocation || 'Main Warehouse'})
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>

            {!isEditing && (
              <button
                type="button"
                onClick={form.handleSubmit((values) => submitSingle(values, true))}
                className="h-[42px] px-4 rounded-xl border border-[#2563EB] text-[#2563EB] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-blue-950/50 text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <CopyPlus className="w-4 h-4" aria-hidden="true" />
                <span>Save &amp; Add Another</span>
              </button>
            )}

            <button
              type="submit"
              className="h-[42px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{isEditing ? 'Save Changes' : 'Add Product'}</span>
            </button>
          </div>
        </form>
      ) : (
        /* Quick Add Multiple Tab */
        <div className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Enter multiple products in one go. Leave Code blank to auto-generate unique product codes.
              </p>
              <button
                type="button"
                onClick={() => setBulkRows((prev) => [...prev, createEmptyBulkRow(prev.length + 1)])}
                className="h-9 px-3 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:border-[#2563EB] text-xs font-medium text-[#111827] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>Add Row</span>
              </button>
            </div>

            {bulkError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-[#DC2626] dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{bulkError}</span>
              </div>
            )}

            <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-800 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                    <th className="px-2 py-2.5 whitespace-nowrap">Product Name</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap">Code</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap">Brand</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap">Pack</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap text-right">Btl/Cs</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap text-right">Buy (₹)</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap text-right">Sell (₹)</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap text-right">Cases</th>
                    <th className="px-1.5 py-2.5 whitespace-nowrap text-right">Loose</th>
                    <th className="px-2 py-2.5 whitespace-nowrap text-right">Value</th>
                    <th className="px-1.5 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {bulkRows.map((row, idx) => {
                    const rowMetrics = calculateProductPricingMetrics({
                      bottlesPerCase: row.bottlesPerCase,
                      purchaseCaseRate: row.purchaseCaseRate,
                      sellingCaseRate: row.sellingCaseRate,
                      openingCases: row.openingCases,
                      openingLoose: row.openingLoose,
                    });
                    return (
                      <tr key={row.rowId} className="align-middle">
                        <td className="px-2 py-2 min-w-[148px]">
                          <input
                            type="text"
                            aria-label={`Row ${idx + 1} product name`}
                            value={row.name}
                            onChange={(e) => updateBulkRow(row.rowId, 'name', e.target.value)}
                            placeholder={`Product ${idx + 1} name`}
                            className="w-full h-9 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-2 min-w-[128px]">
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              aria-label={`Row ${idx + 1} product code`}
                              value={row.sku}
                              onChange={(e) => updateBulkRow(row.rowId, 'sku', e.target.value)}
                              placeholder="Auto"
                              className="w-full min-w-[68px] h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular uppercase text-[#111827] dark:text-slate-100"
                            />
                            <button
                              type="button"
                              title="Auto-generate code"
                              aria-label={`Auto-generate code for row ${idx + 1}`}
                              onClick={() => handleAutoSkuBulkRow(row.rowId)}
                              className="h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#2563EB] hover:bg-[#EFF6FF] dark:hover:bg-slate-800 text-[11px] font-medium shrink-0"
                            >
                              Auto
                            </button>
                          </div>
                        </td>
                        <td className="px-1.5 py-2 w-[96px]">
                          <input
                            type="text"
                            aria-label={`Row ${idx + 1} brand`}
                            value={row.brand}
                            onChange={(e) => updateBulkRow(row.rowId, 'brand', e.target.value)}
                            className="w-full h-9 px-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-2 w-[112px]">
                          <select
                            aria-label={`Row ${idx + 1} pack preset`}
                            value={
                              PACK_PRESETS.find((p) => p.packSize === row.packSize)?.id ?? ''
                            }
                            onChange={(e) => {
                              if (e.target.value) {
                                handleApplyPresetToBulkRow(row.rowId, e.target.value);
                              }
                            }}
                            className="w-full h-9 px-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-[#111827] dark:text-slate-100"
                          >
                            <option value="">Custom</option>
                            {PACK_PRESETS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.packSize}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-1.5 py-2 w-[60px]">
                          <input
                            type="number"
                            min={1}
                            aria-label={`Row ${idx + 1} bottles per case`}
                            value={row.bottlesPerCase}
                            onChange={(e) =>
                              updateBulkRow(row.rowId, 'bottlesPerCase', Number(e.target.value))
                            }
                            className="w-full h-9 px-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-right text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-2 w-[72px]">
                          <input
                            type="number"
                            min={1}
                            aria-label={`Row ${idx + 1} buy price`}
                            value={row.purchaseCaseRate}
                            onChange={(e) =>
                              updateBulkRow(row.rowId, 'purchaseCaseRate', Number(e.target.value))
                            }
                            className="w-full h-9 px-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-right text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-2 w-[72px]">
                          <input
                            type="number"
                            min={1}
                            aria-label={`Row ${idx + 1} sell price`}
                            value={row.sellingCaseRate}
                            onChange={(e) =>
                              updateBulkRow(row.rowId, 'sellingCaseRate', Number(e.target.value))
                            }
                            className="w-full h-9 px-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-right text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-2 w-[62px]">
                          <input
                            type="number"
                            min={0}
                            aria-label={`Row ${idx + 1} starting cases`}
                            value={row.openingCases}
                            onChange={(e) =>
                              updateBulkRow(row.rowId, 'openingCases', Number(e.target.value))
                            }
                            className="w-full h-9 px-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-right text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-1.5 py-2 w-[56px]">
                          <input
                            type="number"
                            min={0}
                            aria-label={`Row ${idx + 1} loose bottles`}
                            value={row.openingLoose}
                            onChange={(e) =>
                              updateBulkRow(row.rowId, 'openingLoose', Number(e.target.value))
                            }
                            className="w-full h-9 px-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-right text-[#111827] dark:text-slate-100"
                          />
                        </td>
                        <td className="px-2 py-2 text-right font-mono-tabular text-xs font-semibold text-[#172554] dark:text-blue-300 whitespace-nowrap">
                          {formatINR(rowMetrics.openingStockValue)}
                        </td>
                        <td className="px-1.5 py-2 text-right">
                          <button
                            type="button"
                            disabled={bulkRows.length <= 1}
                            onClick={() =>
                              setBulkRows((prev) => prev.filter((item) => item.rowId !== row.rowId))
                            }
                            aria-label={`Remove row ${idx + 1}`}
                            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] disabled:opacity-30"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-[#64748B] dark:text-slate-400">
              <span className="font-semibold text-[#111827] dark:text-slate-100 font-mono-tabular">
                {bulkSummary.filledCount}
              </span>{' '}
              products ready · Total Starting Value{' '}
              <span className="font-bold font-mono-tabular text-[#172554] dark:text-blue-300">
                {formatINR(bulkSummary.totalOpeningValue)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-slate-700 text-sm font-medium text-[#64748B] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBulk}
                className="h-[42px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Add All Products</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
