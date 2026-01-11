import { Search, Filter, FileDown, ArrowUpDown, ArrowUp, ArrowDown, CheckSquare, Square, SlidersHorizontal } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import ProductRow from './ProductRow';
import type { ProductsTableProps, SortField } from './types';
import type { Product } from '../../types';

export default function ProductsTable({
  products,
  allFilteredProducts,
  selectedProductIds,
  expandedProductId,
  sortField,
  sortDirection,
  searchQuery,
  platforms,
  onSearchChange,
  onSort,
  onToggleSelection,
  onToggleAll,
  onSelectAllFiltered,
  onExpand,
  onEdit,
  onDelete,
  onSync,
  onAddMapping,
  onOpenFilter,
  onExport,
}: ProductsTableProps) {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Close export menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allPageSelected = products.length > 0 && products.every(p => selectedProductIds.includes(p.id));
  const someSelected = selectedProductIds.length > 0 && !allPageSelected;
  const allFilteredSelected = allFilteredProducts.length > 0 && allFilteredProducts.every(p => selectedProductIds.includes(p.id));
  const showSelectAllBanner = allPageSelected && allFilteredProducts.length > products.length && !allFilteredSelected;

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-emerald-500" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-emerald-500" />
    );
  };

  const SortableHeader = ({
    field,
    children,
  }: {
    field: SortField;
    children: React.ReactNode;
  }) => (
    <th
      className="group px-4 py-4 text-left cursor-pointer select-none transition-colors hover:bg-white/10"
      onClick={() => onSort(field)}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-semibold text-white uppercase tracking-wider">
          {children}
        </span>
        {getSortIcon(field)}
      </div>
    </th>
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm shadow-slate-200/50 overflow-hidden">
      {/* Premium Toolbar */}
      <div className="px-5 py-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Ürün adı, SKU veya barkod ara..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenFilter}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filtrele</span>
            </button>

            {/* Export Dropdown */}
            <div className="relative" ref={exportMenuRef}>
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
              >
                <FileDown className="w-4 h-4" />
                <span className="hidden sm:inline">Dışa Aktar</span>
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg shadow-slate-200/50 border border-slate-200 z-10 overflow-hidden">
                  <button
                    onClick={() => {
                      onExport('excel');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={() => {
                      onExport('csv');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    CSV (.csv)
                  </button>
                  <div className="border-t border-slate-100" />
                  <button
                    onClick={() => {
                      onExport('template');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-emerald-600 font-medium hover:bg-emerald-50 transition-colors"
                  >
                    Şablon İndir
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800">
              <th className="px-4 py-4 w-12">
                <button
                  onClick={onToggleAll}
                  className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                >
                  {allPageSelected ? (
                    <CheckSquare className="w-5 h-5 text-emerald-400" />
                  ) : someSelected ? (
                    <div className="w-5 h-5 border-2 border-emerald-400 rounded bg-emerald-400/20" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </button>
              </th>
              <SortableHeader field="name">Ürün</SortableHeader>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  SKU / Barkod
                </span>
              </th>
              <SortableHeader field="masterStock">Ana Stok</SortableHeader>
              <SortableHeader field="safetyStock">Güv. Stok</SortableHeader>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  Platformlar
                </span>
              </th>
              <th className="px-4 py-4 text-center">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">
                  İşlemler
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {/* Select All Banner */}
            {showSelectAllBanner && (
              <tr className="bg-blue-50 border-b border-blue-100">
                <td colSpan={7} className="px-4 py-3 text-center">
                  <span className="text-sm text-blue-700">
                    Bu sayfadaki <strong>{products.length}</strong> ürün seçildi.{' '}
                    <button
                      onClick={onSelectAllFiltered}
                      className="text-blue-600 font-semibold hover:text-blue-800 underline underline-offset-2"
                    >
                      Tüm {allFilteredProducts.length} ürünü seç
                    </button>
                  </span>
                </td>
              </tr>
            )}
            {/* Show when all filtered products are selected */}
            {allFilteredSelected && allFilteredProducts.length > products.length && (
              <tr className="bg-emerald-50 border-b border-emerald-100">
                <td colSpan={7} className="px-4 py-3 text-center">
                  <span className="text-sm text-emerald-700">
                    Tüm <strong>{allFilteredProducts.length}</strong> ürün seçildi.{' '}
                    <button
                      onClick={onToggleAll}
                      className="text-emerald-600 font-semibold hover:text-emerald-800 underline underline-offset-2"
                    >
                      Seçimi temizle
                    </button>
                  </span>
                </td>
              </tr>
            )}
            {products.map((product: Product, index: number) => (
              <ProductRow
                key={product.id}
                product={product}
                isSelected={selectedProductIds.includes(product.id)}
                isExpanded={expandedProductId === product.id}
                platforms={platforms}
                onToggleSelection={() => onToggleSelection(product.id)}
                onToggleExpand={() =>
                  onExpand(expandedProductId === product.id ? null : product.id)
                }
                onEdit={() => onEdit(product)}
                onDelete={() => onDelete(product.id)}
                onSync={() => onSync(product.id)}
                onAddMapping={() => onAddMapping(product)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <div className="text-center py-16">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4">
            <Search className="w-7 h-7 text-slate-400" />
          </div>
          <p className="text-slate-500 font-medium">Gösterilecek ürün bulunamadı</p>
          <p className="text-slate-400 text-sm mt-1">Filtreleri değiştirmeyi veya yeni ürün eklemeyi deneyin</p>
        </div>
      )}
    </div>
  );
}
