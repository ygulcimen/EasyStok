import { useState, useEffect, useCallback, useMemo } from 'react';
import { productsAPI, platformsAPI, userAPI } from '../../../services/api';
import type { Product, PlatformConnection, Subscription } from '../../../types';
import type { SourceFilter, SortField, SortDirection, StockStatusFilter, ProductStats, SourceCounts } from '../types';

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [productsData, platformsData, subscriptionData] = await Promise.all([
        productsAPI.getAll(),
        platformsAPI.getAll(),
        userAPI.getSubscription(),
      ]);
      setProducts(productsData);
      setPlatforms(platformsData);
      setSubscription(subscriptionData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const hasPlatformAccess = subscription?.hasPlatformAccess ?? false;

  return {
    products,
    platforms,
    subscription,
    loading,
    hasPlatformAccess,
    refreshData: loadData,
  };
}

export function useProductFiltering(
  products: Product[],
  sourceFilter: SourceFilter,
  searchQuery: string,
  selectedPlatformFilter: string | null,
  stockStatusFilter: StockStatusFilter,
  showLowStockOnly: boolean
) {
  return useMemo(() => {
    let filtered = [...products];

    // Source filter
    if (sourceFilter === 'platform') {
      filtered = filtered.filter(p => p.mappings.length > 0);
    } else if (sourceFilter === 'manual') {
      filtered = filtered.filter(p => p.source === 'manual' || (p.source === 'platform' && p.mappings.length === 0));
    } else if (sourceFilter === 'import') {
      filtered = filtered.filter(p => p.source === 'import');
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.masterSKU?.toLowerCase().includes(query) ||
        p.barcode?.toLowerCase().includes(query)
      );
    }

    // Platform filter
    if (selectedPlatformFilter) {
      filtered = filtered.filter(p =>
        p.mappings.some(m => m.platformConnectionId.toString() === selectedPlatformFilter)
      );
    }

    // Stock status filter
    if (stockStatusFilter !== 'all') {
      filtered = filtered.filter(p => {
        const sellable = Math.max(p.masterStock - p.safetyStock, 0);
        if (stockStatusFilter === 'out') return sellable === 0;
        if (stockStatusFilter === 'low') return sellable > 0 && sellable <= p.safetyStock;
        if (stockStatusFilter === 'normal') return sellable > p.safetyStock;
        return true;
      });
    }

    // Low stock only filter
    if (showLowStockOnly) {
      filtered = filtered.filter(p => {
        const sellable = Math.max(p.masterStock - p.safetyStock, 0);
        return sellable <= p.safetyStock;
      });
    }

    return filtered;
  }, [products, sourceFilter, searchQuery, selectedPlatformFilter, stockStatusFilter, showLowStockOnly]);
}

export function useProductSorting(
  products: Product[],
  sortField: SortField | null,
  sortDirection: SortDirection
) {
  return useMemo(() => {
    if (!sortField) return products;

    return [...products].sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'masterStock':
          comparison = a.masterStock - b.masterStock;
          break;
        case 'safetyStock':
          comparison = a.safetyStock - b.safetyStock;
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [products, sortField, sortDirection]);
}

export function useProductStats(products: Product[]): ProductStats {
  return useMemo(() => {
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStock = 0;

    products.forEach(p => {
      totalStock += p.masterStock;
      const sellable = Math.max(p.masterStock - p.safetyStock, 0);
      if (sellable === 0) {
        outOfStockCount++;
      } else if (sellable <= p.safetyStock) {
        lowStockCount++;
      }
    });

    return {
      totalProducts: products.length,
      totalStock,
      lowStockCount,
      outOfStockCount,
    };
  }, [products]);
}

export function useSourceCounts(products: Product[]): SourceCounts {
  return useMemo(() => ({
    all: products.length,
    platform: products.filter(p => p.mappings.length > 0).length,
    manual: products.filter(p => p.source === 'manual' || (p.source === 'platform' && p.mappings.length === 0)).length,
    import: products.filter(p => p.source === 'import').length,
  }), [products]);
}

export function usePagination<T>(items: T[], currentPage: number, itemsPerPage: number) {
  return useMemo(() => {
    const totalPages = Math.ceil(items.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedItems = items.slice(startIndex, endIndex);

    return {
      paginatedItems,
      totalPages,
      totalItems: items.length,
      startIndex: startIndex + 1,
      endIndex: Math.min(endIndex, items.length),
    };
  }, [items, currentPage, itemsPerPage]);
}
