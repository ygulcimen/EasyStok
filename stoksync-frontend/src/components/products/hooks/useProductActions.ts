import { useCallback } from 'react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { productsAPI } from '../../../services/api';
import type { Product } from '../../../types';
import type {
  CreateProductFormData,
  EditProductFormData,
  MappingFormData,
  BulkEntryRow,
} from '../types';
import {
  SWAL_DARK_THEME,
  TOAST_SUCCESS_STYLE,
  TOAST_ERROR_STYLE,
  DEFAULT_CREATE_FORM,
  DEFAULT_EDIT_FORM,
  DEFAULT_MAPPING_FORM,
} from '../constants';

export function useProductActions(refreshData: () => Promise<void>) {
  const handleCreate = useCallback(
    async (
      formData: CreateProductFormData,
      setShowCreateModal: (show: boolean) => void,
      setCreateFormData: (data: CreateProductFormData) => void
    ) => {
      try {
        await productsAPI.create({ ...formData, source: 'manual' });
        setShowCreateModal(false);
        setCreateFormData(DEFAULT_CREATE_FORM);
        toast.success('Ürün başarıyla oluşturuldu!', { duration: 3000, style: TOAST_SUCCESS_STYLE });
        refreshData();
      } catch (error) {
        console.error('Error creating product:', error);
        toast.error('Ürün oluşturulurken bir hata oluştu', { duration: 4000, style: TOAST_ERROR_STYLE });
      }
    },
    [refreshData]
  );

  const handleUpdate = useCallback(
    async (
      selectedProduct: Product,
      editFormData: EditProductFormData,
      setShowEditModal: (show: boolean) => void,
      setSelectedProduct: (product: Product | null) => void,
      setEditFormData: (data: EditProductFormData) => void
    ) => {
      try {
        const response = await productsAPI.update(selectedProduct.id, editFormData);
        setShowEditModal(false);
        setSelectedProduct(null);
        setEditFormData(DEFAULT_EDIT_FORM);

        if (response.syncedToPlatforms) {
          toast.success('Ürün güncellendi ve platformlara senkronize edildi!', {
            duration: 3000,
            style: TOAST_SUCCESS_STYLE,
          });
        } else {
          toast.success('Ürün güncellendi!', { duration: 3000, style: TOAST_SUCCESS_STYLE });
        }
        refreshData();
      } catch (error) {
        console.error('Error updating product:', error);
        toast.error('Ürün güncellenirken bir hata oluştu', { duration: 4000, style: TOAST_ERROR_STYLE });
      }
    },
    [refreshData]
  );

  const handleDelete = useCallback(
    async (id: number) => {
      const result = await Swal.fire({
        icon: 'warning',
        title: 'Emin misiniz?',
        text: 'Bu ürünü silmek istediğinize emin misiniz?',
        ...SWAL_DARK_THEME,
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Evet, Sil',
        cancelButtonText: 'İptal',
      });

      if (result.isConfirmed) {
        try {
          await productsAPI.delete(id);
          toast.success('Ürün silindi', { duration: 3000, style: TOAST_SUCCESS_STYLE });
          refreshData();
        } catch (error) {
          console.error('Error deleting product:', error);
          toast.error('Ürün silinirken bir hata oluştu', { duration: 4000, style: TOAST_ERROR_STYLE });
        }
      }
    },
    [refreshData]
  );

  const handleSync = useCallback(
    async (id: number) => {
      try {
        await productsAPI.sync(id);
        toast.success('Stok senkronizasyonu başlatıldı!', { duration: 3000, style: TOAST_SUCCESS_STYLE });
        refreshData();
      } catch (error) {
        console.error('Error syncing product:', error);
        toast.error('Senkronizasyon başlatılırken bir hata oluştu', {
          duration: 4000,
          style: TOAST_ERROR_STYLE,
        });
      }
    },
    [refreshData]
  );

  const handleAddMapping = useCallback(
    async (
      selectedProduct: Product,
      mappingFormData: MappingFormData,
      setShowMappingModal: (show: boolean) => void,
      setMappingFormData: (data: MappingFormData) => void,
      setSelectedProduct: (product: Product | null) => void
    ) => {
      try {
        await productsAPI.addMapping(selectedProduct.id, mappingFormData);
        setShowMappingModal(false);
        setMappingFormData(DEFAULT_MAPPING_FORM);
        setSelectedProduct(null);
        toast.success('Platform bağlantısı eklendi', { duration: 3000, style: TOAST_SUCCESS_STYLE });
        refreshData();
      } catch (error) {
        console.error('Error adding mapping:', error);
        Swal.fire({
          icon: 'error',
          title: 'Hata',
          text: 'Platform bağlantısı eklenirken bir hata oluştu',
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#22c55e',
        });
      }
    },
    [refreshData]
  );

  const handleBulkDelete = useCallback(
    async (
      selectedProductIds: number[],
      setSelectedProductIds: (ids: number[]) => void
    ) => {
      if (selectedProductIds.length === 0) return;

      const result = await Swal.fire({
        icon: 'warning',
        title: 'Emin misiniz?',
        text: `${selectedProductIds.length} ürünü silmek istediğinize emin misiniz?`,
        ...SWAL_DARK_THEME,
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Evet, Sil',
        cancelButtonText: 'İptal',
      });

      if (result.isConfirmed) {
        Swal.fire({
          title: 'Siliniyor...',
          html: `<p>${selectedProductIds.length} ürün siliniyor...</p>`,
          ...SWAL_DARK_THEME,
          allowOutsideClick: false,
          allowEscapeKey: false,
          showConfirmButton: false,
          didOpen: () => Swal.showLoading(),
        });

        try {
          const response = await productsAPI.bulkDelete(selectedProductIds);

          if (response.failedCount === 0) {
            Swal.fire({
              icon: 'success',
              title: 'Başarılı',
              text: `${response.deletedCount} ürün başarıyla silindi`,
              ...SWAL_DARK_THEME,
              confirmButtonColor: '#22c55e',
            });
          } else {
            Swal.fire({
              icon: 'warning',
              title: 'Kısmi Başarı',
              text: `${response.deletedCount} ürün silindi, ${response.failedCount} ürün silinemedi`,
              ...SWAL_DARK_THEME,
              confirmButtonColor: '#f59e0b',
            });
          }
          setSelectedProductIds([]);
          refreshData();
        } catch (error) {
          console.error('Error deleting products:', error);
          Swal.fire({
            icon: 'error',
            title: 'Hata',
            text: 'Ürünler silinirken bir hata oluştu',
            ...SWAL_DARK_THEME,
            confirmButtonColor: '#ef4444',
          });
        }
      }
    },
    [refreshData]
  );

  const handleBulkEdit = useCallback(
    async (
      selectedProductIds: number[],
      products: Product[],
      bulkEditStocks: Record<number, { masterStock: number; safetyStock: number }>,
      setShowBulkEditModal: (show: boolean) => void,
      setSelectedProductIds: (ids: number[]) => void,
      setBulkEditStocks: (stocks: Record<number, { masterStock: number; safetyStock: number }>) => void
    ) => {
      if (selectedProductIds.length === 0) return;

      setShowBulkEditModal(false);

      Swal.fire({
        title: 'Güncelleniyor...',
        html: `<p>0 / ${selectedProductIds.length} ürün güncellendi</p>`,
        ...SWAL_DARK_THEME,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => Swal.showLoading(),
      });

      let successCount = 0;
      let failCount = 0;

      for (const productId of selectedProductIds) {
        const product = products.find((p) => p.id === productId);
        if (!product) continue;

        const newStocks = bulkEditStocks[productId] || {
          masterStock: product.masterStock,
          safetyStock: product.safetyStock,
        };

        try {
          await productsAPI.update(productId, {
            name: product.name,
            masterStock: newStocks.masterStock,
            safetyStock: newStocks.safetyStock,
          });
          successCount++;
          Swal.update({ html: `<p>${successCount} / ${selectedProductIds.length} ürün güncellendi</p>` });
        } catch (error) {
          console.error(`Error updating product ${productId}:`, error);
          failCount++;
        }
      }

      setSelectedProductIds([]);
      setBulkEditStocks({});

      if (failCount === 0) {
        Swal.fire({
          icon: 'success',
          title: 'Başarılı',
          text: `${successCount} ürün başarıyla güncellendi`,
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#22c55e',
        });
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Kısmi Başarı',
          text: `${successCount} ürün güncellendi, ${failCount} ürün başarısız oldu`,
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#f59e0b',
        });
      }
      refreshData();
    },
    [refreshData]
  );

  const handleBulkEntry = useCallback(
    async (rows: BulkEntryRow[]) => {
      Swal.fire({
        title: 'Ürünler Ekleniyor...',
        html: `<p>0 / ${rows.length} ürün eklendi</p>`,
        ...SWAL_DARK_THEME,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => Swal.showLoading(),
      });

      let successCount = 0;
      let failCount = 0;

      for (const row of rows) {
        try {
          await productsAPI.create({
            barcode: row.barcode,
            name: row.name,
            masterSKU: row.sku,
            masterStock: row.stock,
            safetyStock: row.safetyStock,
            source: 'manual',
          });
          successCount++;
          Swal.update({ html: `<p>${successCount} / ${rows.length} ürün eklendi</p>` });
        } catch (error) {
          console.error('Error creating product:', error);
          failCount++;
        }
      }

      if (failCount === 0) {
        Swal.fire({
          icon: 'success',
          title: 'Başarılı',
          text: `${successCount} ürün başarıyla eklendi`,
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#22c55e',
        });
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Kısmi Başarı',
          text: `${successCount} ürün eklendi, ${failCount} ürün eklenemedi`,
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#f59e0b',
        });
      }
      refreshData();
    },
    [refreshData]
  );

  const handleExcelImport = useCallback(
    async (file: File) => {
      Swal.fire({
        title: 'Dosya İşleniyor...',
        ...SWAL_DARK_THEME,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => Swal.showLoading(),
      });

      try {
        const previewResult = await productsAPI.importPreview(file);

        if (previewResult.errorCount > 0 || previewResult.rows.length === 0) {
          Swal.fire({
            icon: 'error',
            title: 'Hata',
            html: `<p>${previewResult.errors.join('<br/>')}</p>`,
            ...SWAL_DARK_THEME,
            confirmButtonColor: '#ef4444',
          });
          return;
        }

        const validRows = previewResult.rows
          .filter((r) => r.action !== 'error')
          .map((r) => ({
            barcode: r.barcode,
            name: r.name,
            sku: r.sku,
            masterStock: r.masterStock,
            safetyStock: r.safetyStock,
            salePrice: r.salePrice,
          }));

        const importResult = await productsAPI.importApply(validRows);

        Swal.fire({
          icon: 'success',
          title: 'Başarılı',
          text: `${importResult.created} ürün eklendi, ${importResult.updated} ürün güncellendi`,
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#22c55e',
        });
        refreshData();
      } catch (error) {
        console.error('Error importing Excel:', error);
        Swal.fire({
          icon: 'error',
          title: 'Hata',
          text: 'Dosya içe aktarılırken bir hata oluştu',
          ...SWAL_DARK_THEME,
          confirmButtonColor: '#ef4444',
        });
      }
    },
    [refreshData]
  );

  return {
    handleCreate,
    handleUpdate,
    handleDelete,
    handleSync,
    handleAddMapping,
    handleBulkDelete,
    handleBulkEdit,
    handleBulkEntry,
    handleExcelImport,
  };
}
