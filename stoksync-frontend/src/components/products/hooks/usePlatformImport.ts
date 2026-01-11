import { useState, useCallback } from 'react';
import { trendyolApi, type TrendyolProduct } from '../../../services/trendyolApi';
import { hepsiburadaApi, type HepsiburadaProduct } from '../../../services/hepsiburadaApi';
import type { PlatformConnection } from '../../../types';
import Swal from 'sweetalert2';
import { SWAL_DARK_THEME } from '../constants';

interface TrendyolImportState {
  products: TrendyolProduct[];
  selectedBarcodes: string[];
  loading: boolean;
  isModalOpen: boolean;
}

interface HepsiburadaImportState {
  products: HepsiburadaProduct[];
  selectedSkus: string[];
  loading: boolean;
  isModalOpen: boolean;
}

export function useTrendyolImport(platforms: PlatformConnection[], onSuccess: () => void) {
  const [state, setState] = useState<TrendyolImportState>({
    products: [],
    selectedBarcodes: [],
    loading: false,
    isModalOpen: false,
  });

  const getTrendyolConnection = useCallback(() => {
    return platforms.find(p => p.platformType === 'Trendyol' && p.isActive);
  }, [platforms]);

  const fetchProducts = useCallback(async () => {
    const connection = getTrendyolConnection();
    if (!connection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Aktif Trendyol bağlantısı bulunamadı',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    // Show loading indicator
    Swal.fire({
      title: 'Ürünler Getiriliyor...',
      html: '<p>Trendyol ürünleri yükleniyor, lütfen bekleyin...</p>',
      ...SWAL_DARK_THEME,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      setState(prev => ({ ...prev, loading: true }));
      const response = await trendyolApi.fetchProducts(connection.id);

      Swal.close(); // Close loading indicator

      if (response.products.length === 0) {
        Swal.fire({
          icon: 'info',
          title: 'Ürün Bulunamadı',
          text: 'Trendyol\'da ürün bulunamadı',
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#22c55e',
        });
        setState(prev => ({ ...prev, loading: false }));
        return;
      }

      setState(prev => ({
        ...prev,
        products: response.products,
        selectedBarcodes: [],
        isModalOpen: true,
        loading: false,
      }));
    } catch (error) {
      console.error('Error fetching Trendyol products:', error);
      setState(prev => ({ ...prev, loading: false }));
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Trendyol ürünleri getirilirken hata oluştu',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
    }
  }, [getTrendyolConnection]);

  const importProducts = useCallback(async () => {
    const connection = getTrendyolConnection();
    if (!connection) return;

    setState(prev => ({ ...prev, isModalOpen: false }));

    Swal.fire({
      title: 'Ürünler İçe Aktarılıyor...',
      html: '<p>Trendyol ürünleri yükleniyor, lütfen bekleyin...</p>',
      ...SWAL_DARK_THEME,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      setState(prev => ({ ...prev, loading: true }));
      const response = await trendyolApi.importProducts(
        connection.id,
        state.selectedBarcodes.length > 0 ? state.selectedBarcodes : undefined
      );

      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: response.message,
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });

      setState({
        products: [],
        selectedBarcodes: [],
        loading: false,
        isModalOpen: false,
      });

      onSuccess();
    } catch (error) {
      console.error('Error importing Trendyol products:', error);
      setState(prev => ({ ...prev, loading: false }));
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Ürünler içe aktarılırken hata oluştu',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
    }
  }, [getTrendyolConnection, state.selectedBarcodes, onSuccess]);

  const toggleSelection = useCallback((barcode: string) => {
    setState(prev => ({
      ...prev,
      selectedBarcodes: prev.selectedBarcodes.includes(barcode)
        ? prev.selectedBarcodes.filter(b => b !== barcode)
        : [...prev.selectedBarcodes, barcode],
    }));
  }, []);

  const toggleAll = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedBarcodes:
        prev.selectedBarcodes.length === prev.products.length
          ? []
          : prev.products.map(p => p.barcode),
    }));
  }, []);

  const closeModal = useCallback(() => {
    setState(prev => ({ ...prev, isModalOpen: false }));
  }, []);

  const resyncProducts = useCallback(async () => {
    const connection = getTrendyolConnection();
    if (!connection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Aktif Trendyol bağlantısı bulunamadı',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    // Show loading indicator
    Swal.fire({
      title: 'Tekrar Senkronize Ediliyor...',
      html: '<p>Trendyol ürünleri tekrar senkronize ediliyor, lütfen bekleyin...</p>',
      ...SWAL_DARK_THEME,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const response = await trendyolApi.resyncProducts(connection.id);

      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: response.message,
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });

      onSuccess();
    } catch (error) {
      console.error('Error re-syncing Trendyol products:', error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Ürünler tekrar senkronize edilirken hata oluştu',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
    }
  }, [getTrendyolConnection, onSuccess]);

  return {
    products: state.products,
    selectedBarcodes: state.selectedBarcodes,
    loading: state.loading,
    isModalOpen: state.isModalOpen,
    fetchProducts,
    importProducts,
    resyncProducts,
    toggleSelection,
    toggleAll,
    closeModal,
  };
}

export function useHepsiburadaImport(platforms: PlatformConnection[], onSuccess: () => void) {
  const [state, setState] = useState<HepsiburadaImportState>({
    products: [],
    selectedSkus: [],
    loading: false,
    isModalOpen: false,
  });

  const getHepsiburadaConnection = useCallback(() => {
    return platforms.find(p => p.platformType === 'Hepsiburada' && p.isActive);
  }, [platforms]);

  const fetchProducts = useCallback(async () => {
    const connection = getHepsiburadaConnection();
    if (!connection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Aktif Hepsiburada bağlantısı bulunamadı',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    // Show loading indicator
    Swal.fire({
      title: 'Ürünler Getiriliyor...',
      html: '<p>Hepsiburada ürünleri yükleniyor, lütfen bekleyin...</p>',
      ...SWAL_DARK_THEME,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      setState(prev => ({ ...prev, loading: true }));
      const response = await hepsiburadaApi.fetchProducts(connection.id);

      Swal.close(); // Close loading indicator

      if (response.products.length === 0) {
        Swal.fire({
          icon: 'info',
          title: 'Ürün Bulunamadı',
          text: 'Hepsiburada\'da ürün bulunamadı',
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#22c55e',
        });
        setState(prev => ({ ...prev, loading: false }));
        return;
      }

      setState(prev => ({
        ...prev,
        products: response.products,
        selectedSkus: [],
        isModalOpen: true,
        loading: false,
      }));
    } catch (error) {
      console.error('Error fetching Hepsiburada products:', error);
      setState(prev => ({ ...prev, loading: false }));
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Hepsiburada ürünleri getirilirken hata oluştu',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
    }
  }, [getHepsiburadaConnection]);

  const importProducts = useCallback(async () => {
    const connection = getHepsiburadaConnection();
    if (!connection) return;

    setState(prev => ({ ...prev, isModalOpen: false }));

    Swal.fire({
      title: 'Ürünler İçe Aktarılıyor...',
      html: '<p>Hepsiburada ürünleri yükleniyor, lütfen bekleyin...</p>',
      ...SWAL_DARK_THEME,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      setState(prev => ({ ...prev, loading: true }));
      const response = await hepsiburadaApi.importProducts(
        connection.id,
        state.selectedSkus.length > 0 ? state.selectedSkus : undefined
      );

      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: response.message,
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });

      setState({
        products: [],
        selectedSkus: [],
        loading: false,
        isModalOpen: false,
      });

      onSuccess();
    } catch (error) {
      console.error('Error importing Hepsiburada products:', error);
      setState(prev => ({ ...prev, loading: false }));
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Ürünler içe aktarılırken hata oluştu',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
    }
  }, [getHepsiburadaConnection, state.selectedSkus, onSuccess]);

  const toggleSelection = useCallback((sku: string) => {
    setState(prev => ({
      ...prev,
      selectedSkus: prev.selectedSkus.includes(sku)
        ? prev.selectedSkus.filter(s => s !== sku)
        : [...prev.selectedSkus, sku],
    }));
  }, []);

  const toggleAll = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedSkus:
        prev.selectedSkus.length === prev.products.length
          ? []
          : prev.products.map(p => p.merchantSku),
    }));
  }, []);

  const closeModal = useCallback(() => {
    setState(prev => ({ ...prev, isModalOpen: false }));
  }, []);

  const resyncProducts = useCallback(async () => {
    const connection = getHepsiburadaConnection();
    if (!connection) {
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Aktif Hepsiburada bağlantısı bulunamadı',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
      return;
    }

    // Show loading indicator
    Swal.fire({
      title: 'Tekrar Senkronize Ediliyor...',
      html: '<p>Hepsiburada ürünleri tekrar senkronize ediliyor, lütfen bekleyin...</p>',
      ...SWAL_DARK_THEME,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const response = await hepsiburadaApi.resyncProducts(connection.id);

      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: response.message,
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });

      onSuccess();
    } catch (error) {
      console.error('Error re-syncing Hepsiburada products:', error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Ürünler tekrar senkronize edilirken hata oluştu',
        ...SWAL_DARK_THEME,
        confirmButtonColor: '#22c55e',
      });
    }
  }, [getHepsiburadaConnection, onSuccess]);

  return {
    products: state.products,
    selectedSkus: state.selectedSkus,
    loading: state.loading,
    isModalOpen: state.isModalOpen,
    fetchProducts,
    importProducts,
    resyncProducts,
    toggleSelection,
    toggleAll,
    closeModal,
  };
}
