import { create } from "zustand";
import * as adminSvc from "@/services/adminService";
import { escapeForOrFilter } from "@/utils/helpers";

const resolveProductRelations = (vals, { categories, partners, suppliers }) => {
  const category = categories.find((c) => String(c.id) === String(vals.category_id));
  const partner = partners.find((p) => String(p.id) === String(vals.partner_id));
  const supplier = suppliers.find((s) => String(s.id) === String(vals.supplier_id));

  return {
    product_categories: category ? { name: category.name } : null,
    partners: partner ? { name: partner.name } : null,
    suppliers: supplier ? { name: supplier.name } : null,
    product_images: (vals.images || [])
      .map((img) => ({ image_url: img.image_url || img.previewUrl }))
      .filter((img) => Boolean(img.image_url)),
  };
};

export const useProductStore = create((set, get) => ({
  // Shared catalog reference data
  categories: [],
  categoriesLoaded: false,

  // Admin catalog state
  adminProducts: [],
  adminPartners: [],
  adminSuppliers: [],
  adminRefsLoaded: false,
  adminTotal: 0,
  adminPage: 1,
  adminPageSize: 10,
  adminFilterCategory: "",
  adminLoading: false,
  adminEditing: null,

  // Public products state
  publicProducts: [],
  publicTotal: 0,
  publicPage: 1,
  publicRegion: "",
  publicSearchInput: "",
  publicSearchTerm: "",
  publicSortOrder: "asc",
  publicCategoryId: null,
  publicLoading: false,
  publicProductDetails: {},

  // Admin setters
  setAdminPage: (adminPage) => set({ adminPage }),
  setAdminFilterCategory: (cat) =>
    set({
      adminFilterCategory: cat === "all" ? "" : cat,
      adminPage: 1,
    }),
  setAdminEditing: (adminEditing) => set({ adminEditing }),

  // Public setters
  setPublicRegion: (publicRegion) => set({ publicRegion, publicPage: 1 }),
  setPublicSearchInput: (publicSearchInput) => set({ publicSearchInput }),
  setPublicSearchTerm: (publicSearchTerm) => set({ publicSearchTerm, publicPage: 1 }),
  setPublicSortOrder: (publicSortOrder) => set({ publicSortOrder, publicPage: 1 }),
  setPublicCategoryId: (id) =>
    set((state) => ({
      publicCategoryId: state.publicCategoryId === id ? null : id,
      publicPage: 1,
    })),
  setPublicPage: (publicPage) => set({ publicPage }),

  loadAdminProducts: async ({ page, pageSize, category_id, forceRefs = false } = {}) => {
    const state = get();
    const targetPage = page ?? state.adminPage;
    const targetPageSize = pageSize ?? state.adminPageSize;
    const targetCat = category_id !== undefined ? category_id : state.adminFilterCategory;
    const normalizedCat = targetCat && targetCat !== "all" ? targetCat : undefined;

    set({ adminLoading: true });
    try {
      if (!state.adminRefsLoaded || forceRefs) {
        const [cats, partnersRes, suppliersRes] = await Promise.all([
          adminSvc.fetchCategories(),
          adminSvc.fetchPartners({ page: 1, pageSize: 200 }),
          adminSvc.fetchSuppliers({ page: 1, pageSize: 200 }),
        ]);
        set({
          categories: cats,
          categoriesLoaded: true,
          adminPartners: partnersRes.data || [],
          adminSuppliers: suppliersRes.data || [],
          adminRefsLoaded: true,
        });
      }

      const { data, count } = await adminSvc.fetchProducts({
        page: targetPage,
        pageSize: targetPageSize,
        category_id: normalizedCat,
      });

      set({
        adminProducts: data,
        adminTotal: count,
        adminPage: targetPage,
        adminPageSize: targetPageSize,
      });
    } finally {
      set({ adminLoading: false });
    }
  },

  addAdminProduct: async (vals) => {
    const state = get();
    const tempId = `temp-${Date.now()}`;
    const relations = resolveProductRelations(vals, {
      categories: state.categories,
      partners: state.adminPartners,
      suppliers: state.adminSuppliers,
    });
    const tempProduct = {
      ...vals,
      ...relations,
      id: tempId,
      created_at: new Date().toISOString(),
    };

    const prevAdminProducts = state.adminProducts;
    const prevAdminTotal = state.adminTotal;
    const prevPublicProducts = state.publicProducts;
    const prevPublicTotal = state.publicTotal;

    set({
      adminProducts: [tempProduct, ...state.adminProducts].slice(0, state.adminPageSize),
      adminTotal: state.adminTotal + 1,
    });

    try {
      const saved = await adminSvc.saveProduct(vals);
      const hydrated = {
        ...relations,
        ...saved,
      };

      set((s) => {
        const updatedAdmin = s.adminProducts.map((p) => (p.id === tempId ? hydrated : p));
        const shouldInsertIntoPublic =
          s.publicProducts.length > 0 &&
          s.publicPage === 1 &&
          (!s.publicRegion || s.publicRegion === hydrated.region) &&
          (!s.publicCategoryId || String(s.publicCategoryId) === String(hydrated.category_id));

        return {
          adminProducts: updatedAdmin,
          publicProducts: shouldInsertIntoPublic
            ? [hydrated, ...s.publicProducts]
            : s.publicProducts,
          publicTotal: shouldInsertIntoPublic ? s.publicTotal + 1 : s.publicTotal,
          publicProductDetails: {
            ...s.publicProductDetails,
            [hydrated.id]: hydrated,
          },
        };
      });

      return hydrated;
    } catch (err) {
      set({
        adminProducts: prevAdminProducts,
        adminTotal: prevAdminTotal,
        publicProducts: prevPublicProducts,
        publicTotal: prevPublicTotal,
      });
      await get().loadAdminProducts({
        page: get().adminPage,
        pageSize: get().adminPageSize,
        category_id: get().adminFilterCategory,
      }).catch(() => {});
      throw err;
    }
  },

  updateAdminProduct: async (id, vals) => {
    const state = get();
    const prevAdminProducts = state.adminProducts;
    const prevPublicProducts = state.publicProducts;
    const prevPublicDetails = state.publicProductDetails;

    const relations = resolveProductRelations(vals, {
      categories: state.categories,
      partners: state.adminPartners,
      suppliers: state.adminSuppliers,
    });

    const mergeOptimistic = (item) =>
      item.id === id ? { ...item, ...vals, ...relations } : item;

    set({
      adminProducts: state.adminProducts.map(mergeOptimistic),
      publicProducts: state.publicProducts.map(mergeOptimistic),
      publicProductDetails: state.publicProductDetails[id]
        ? {
            ...state.publicProductDetails,
            [id]: mergeOptimistic(state.publicProductDetails[id]),
          }
        : state.publicProductDetails,
    });

    try {
      const saved = await adminSvc.saveProduct(vals, id);
      const hydrated = {
        ...relations,
        ...saved,
      };

      set((s) => ({
        adminEditing: null,
        adminProducts: s.adminProducts.map((p) => (p.id === id ? { ...p, ...hydrated } : p)),
        publicProducts: s.publicProducts.map((p) => (p.id === id ? { ...p, ...hydrated } : p)),
        publicProductDetails: s.publicProductDetails[id]
          ? { ...s.publicProductDetails, [id]: { ...s.publicProductDetails[id], ...hydrated } }
          : s.publicProductDetails,
      }));

      return hydrated;
    } catch (err) {
      set({
        adminProducts: prevAdminProducts,
        publicProducts: prevPublicProducts,
        publicProductDetails: prevPublicDetails,
      });
      await get().loadAdminProducts({
        page: get().adminPage,
        pageSize: get().adminPageSize,
        category_id: get().adminFilterCategory,
      }).catch(() => {});
      throw err;
    }
  },

  deleteAdminProduct: async (id) => {
    const state = get();
    const prevAdminProducts = state.adminProducts;
    const prevAdminTotal = state.adminTotal;
    const prevPublicProducts = state.publicProducts;
    const prevPublicTotal = state.publicTotal;
    const prevPublicDetails = state.publicProductDetails;

    const existedInPublic = state.publicProducts.some((p) => p.id === id);
    const nextDetails = { ...state.publicProductDetails };
    delete nextDetails[id];

    set({
      adminProducts: state.adminProducts.filter((p) => p.id !== id),
      adminTotal: Math.max(0, state.adminTotal - 1),
      publicProducts: state.publicProducts.filter((p) => p.id !== id),
      publicTotal: existedInPublic ? Math.max(0, state.publicTotal - 1) : state.publicTotal,
      publicProductDetails: nextDetails,
    });

    try {
      await adminSvc.deleteProduct(id);
    } catch (err) {
      set({
        adminProducts: prevAdminProducts,
        adminTotal: prevAdminTotal,
        publicProducts: prevPublicProducts,
        publicTotal: prevPublicTotal,
        publicProductDetails: prevPublicDetails,
      });
      await get().loadAdminProducts({
        page: get().adminPage,
        pageSize: get().adminPageSize,
        category_id: get().adminFilterCategory,
      }).catch(() => {});
      throw err;
    }
  },

  fetchPublicCategories: async (supabase) => {
    if (get().categoriesLoaded && get().categories.length > 0) {
      return get().categories;
    }
    const { data, error } = await supabase
      .from("product_categories")
      .select("id,name")
      .order("name", { ascending: true });

    if (!error && data) {
      set({ categories: data, categoriesLoaded: true });
      return data;
    }
    return get().categories;
  },

  fetchPublicProducts: async (supabase, { pageSize = 12 } = {}) => {
    const { publicRegion, publicSearchTerm, publicSortOrder, publicCategoryId, publicPage } = get();
    set({ publicLoading: true });

    const from = (publicPage - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("products")
      .select(
        `
        *,
        suppliers(id, name),
        product_categories(name),
        product_pricing(min_quantity, max_quantity, price),
        product_images(image_url)
      `,
        { count: "exact" }
      )
      .order("price", { ascending: publicSortOrder === "asc", nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (publicRegion) query = query.eq("region", publicRegion);
    if (publicCategoryId) query = query.eq("category_id", publicCategoryId);
    if (publicSearchTerm.trim()) {
      const pattern = escapeForOrFilter(`%${publicSearchTerm.trim()}%`);
      query = query.or(`name.ilike.${pattern},description.ilike.${pattern}`);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Error fetching products:", error);
      set({ publicProducts: [], publicTotal: 0, publicLoading: false });
      return;
    }

    set({
      publicProducts: data || [],
      publicTotal: count || 0,
      publicLoading: false,
    });
  },

  fetchPublicProductById: async (supabase, id) => {
    const cached = get().publicProductDetails[id];
    if (cached) return cached;

    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        suppliers(id, name, contact_email, phone),
        product_categories(name),
        product_pricing(min_quantity, max_quantity, price),
        product_images(image_url)
      `
      )
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching product:", error);
      return null;
    }

    set((s) => ({
      publicProductDetails: { ...s.publicProductDetails, [id]: data },
    }));
    return data;
  },
}));
