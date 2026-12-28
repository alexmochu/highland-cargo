import { useCallback, useEffect } from "react";
import { toast } from "sonner";
import { useProductStore } from "@/store/product-store";

export default function useProducts({ pageSize = 10 } = {}) {
  const {
    adminProducts: products,
    categories,
    adminPartners: partners,
    adminSuppliers: suppliers,
    adminTotal: total,
    adminPage: page,
    setAdminPage: setPage,
    adminLoading: loading,
    adminEditing: editing,
    setAdminEditing: setEditing,
    adminFilterCategory: filterCategory,
    setAdminFilterCategory: setFilterCategory,
    loadAdminProducts,
    addAdminProduct,
    updateAdminProduct,
    deleteAdminProduct,
  } = useProductStore();

  const load = useCallback(
    async (p = page, cat = filterCategory, forceRefs = false) => {
      try {
        await loadAdminProducts({ page: p, pageSize, category_id: cat, forceRefs });
      } catch (e) {
        toast.error("Failed to load products");
      }
    },
    [loadAdminProducts, page, pageSize, filterCategory]
  );

  // Fetch when page or category filter changes (or on first mount if empty).
  useEffect(() => {
    loadAdminProducts({ page, pageSize, category_id: filterCategory }).catch(() => {
      toast.error("Failed to load products");
    });
  }, [page, pageSize, filterCategory, loadAdminProducts]);

  const addOrUpdate = async (vals) => {
    if (!editing) {
      await toast.promise(addAdminProduct(vals), {
        loading: "Adding product...",
        success: "Product added",
        error: "Failed to add product",
      });
    } else {
      await toast.promise(updateAdminProduct(editing.id, vals), {
        loading: "Updating product...",
        success: "Product updated",
        error: "Failed to update product",
      });
    }
  };

  const remove = async (id) => {
    try {
      await deleteAdminProduct(id);
      toast.success("Product deleted");
    } catch (e) {
      toast.error("Failed to delete product");
    }
  };

  return {
    products,
    categories,
    partners,
    suppliers,
    total,
    page,
    setPage,
    pageSize,
    loading,
    editing,
    setEditing,
    filterCategory,
    setFilterCategory,
    addOrUpdate,
    remove,
    reload: load,
  };
}
