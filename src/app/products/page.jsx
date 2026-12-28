'use client';

import { useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { debounce } from 'lodash';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from "@/components/auth-provider";
import { useProductStore } from "@/store/product-store";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { useTranslation } from '@/i18n/LocaleProvider';

const PAGE_SIZE = 12;

export default function ProductsPage() {
  return (
    <Suspense>
      <Products />
    </Suspense>
  )
}

function Products() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const initialRegion = searchParams.get("region") || "";
  const urlPageParam = Number.parseInt(searchParams.get("page") || "1", 10);
  const urlPage = Number.isFinite(urlPageParam) && urlPageParam > 0 ? urlPageParam : 1;
  const { user } = useAuth();
  const { t } = useTranslation();

  const {
    categories,
    publicProducts: products,
    publicTotal: count,
    publicPage: page,
    publicRegion: region,
    publicSearchInput: searchInput,
    publicSearchTerm: searchTerm,
    publicSortOrder: sortOrder,
    publicCategoryId: categoryId,
    publicLoading: loading,
    setPublicRegion: setRegion,
    setPublicSearchInput: setSearchInput,
    setPublicSearchTerm: setSearchTerm,
    setPublicSortOrder: setSortOrder,
    setPublicCategoryId: toggleCategoryStore,
    setPublicPage: setPage,
    fetchPublicCategories,
    fetchPublicProducts,
  } = useProductStore();

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  const updateUrlPage = useCallback((nextPage) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPage));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  // Sync URL ?region= and ?page= params into global store on mount / URL change.
  useEffect(() => {
    if (initialRegion) {
      setRegion(initialRegion);
    }
  }, [initialRegion, setRegion]);

  useEffect(() => {
    setPage(urlPage);
  }, [urlPage, setPage]);

  // Fetch filter categories once via global store.
  useEffect(() => {
    fetchPublicCategories(supabase);
  }, [supabase, fetchPublicCategories]);

  // Debounce raw keystrokes into a settled search term, and reset to page 1.
  const debouncedSetSearchTerm = useMemo(
    () => debounce((value) => {
      setSearchTerm(value);
      updateUrlPage(1);
    }, 400),
    [setSearchTerm, updateUrlPage]
  );
  useEffect(() => () => debouncedSetSearchTerm.cancel(), [debouncedSetSearchTerm]);

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
    debouncedSetSearchTerm(e.target.value);
  };

  const handleRegionChange = (value) => {
    setRegion(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("region", value);
    else params.delete("region");
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSortChange = (value) => {
    setSortOrder(value);
    updateUrlPage(1);
  };

  const handleCategoryToggle = (id) => {
    toggleCategoryStore(id);
    updateUrlPage(1);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    updateUrlPage(nextPage);
  };

  useEffect(() => {
    fetchPublicProducts(supabase, { pageSize: PAGE_SIZE });
  }, [supabase, region, searchTerm, sortOrder, categoryId, page, fetchPublicProducts]);

  const handleChatClick = (supplierId) => {
    if (!user) {
      router.push("/auth?redirect=/products");
    } else {
      router.push(`/chat?supplier=${supplierId}`);
    }
  };

  return (
    <div className="min-h-screen py-10 px-4 bg-gradient-to-br from-blue-50 via-white to-orange-50">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">

        {/* Filters */}
        <aside className="bg-white p-4 rounded-xl shadow h-fit hidden md:block">
          <h2 className="font-bold text-lg mb-4">{t("products.filtersTitle")}</h2>
          <div>
            <h3 className="font-semibold">{t("products.categoriesTitle")}</h3>
            {categories.map(cat => (
              <label key={cat.id} className="flex items-center gap-2 py-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={categoryId === cat.id}
                  onChange={() => handleCategoryToggle(cat.id)}
                />
                {cat.name}
              </label>
            ))}
          </div>
        </aside>

        {/* Products Grid */}
        <main className="md:col-span-3 space-y-6">
          {/* Wholesale Banner */}
          <div className="bg-white border border-blue-100 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide bg-amber-100 text-amber-800 mb-1">
                Wholesale &amp; Bulk Orders
              </span>
              <p className="text-sm text-gray-600">
                Direct wholesale sourcing from Dubai, China, and the UK with worldwide shipping and secure payments.
              </p>
            </div>
          </div>

          {/* Search + Sort */}
          <div className="flex flex-wrap gap-4 items-center">
            <Input placeholder={t("products.searchPlaceholder")} value={searchInput} onChange={handleSearchChange} />
            <select value={region} onChange={(e) => handleRegionChange(e.target.value)} className="border rounded px-3 py-2">
              <option value="">{t("products.regionAll") || "All Regions"}</option>
              <option value="dubai">{t("products.regionDubai")}</option>
              <option value="china">{t("products.regionChina")}</option>
              <option value="uk">{t("products.regionUk")}</option>
            </select>
            <select value={sortOrder} onChange={(e) => handleSortChange(e.target.value)} className="border rounded px-3 py-2">
              <option value="asc">{t("products.priceLowHigh")}</option>
              <option value="desc">{t("products.priceHighLow")}</option>
            </select>
          </div>

          {loading ? (
            <div className="text-center text-gray-500">{t("products.loading")}</div>
          ) : products.length === 0 ? (
            <div className="text-center text-gray-500">{t("products.noMatch")}</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map(product => {
                  const supplierName = product.suppliers?.name || "Highland Cargo";
                  const initials = supplierName.split(" ").map(w => w[0]).join("");
                  return (
                    <motion.div key={product.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                      <Card className="border-blue-200 shadow hover:shadow-xl transition-all duration-300 h-full">
                        <Link href={`/products/${product.id}`} className="block group">
                          {/* Image carousel */}
                          <div className="relative overflow-hidden">
                            <div className="flex overflow-x-auto snap-x snap-mandatory h-48 scrollbar-hide">
                              {product.product_images && product.product_images.length > 0 ? (
                                product.product_images.slice(0, 4).map((img, i) => (
                                  <Image key={i} src={img.image_url} alt={product.name} width={300} height={200} className="snap-center object-cover w-full h-full" />
                                ))
                              ) : (
                                <Image src="/highland-cargo.png" alt={product.name} width={300} height={200} className="snap-center object-cover w-full h-full" />
                              )}
                            </div>
                          </div>
                          <CardHeader>
                            <CardTitle className="group-hover:text-blue-600 transition-colors">{product.name}</CardTitle>
                          </CardHeader>
                        </Link>
                        <CardContent>
                          <p className="text-sm text-gray-600 line-clamp-3">{product.description}</p>
                          <p className="text-xs mt-2 text-gray-500">{initials} - {supplierName}</p>
                          <p className="text-xs text-gray-500">{t("products.categoryLabel")} {product.product_categories?.name}</p>
                          {product.product_pricing?.length > 0 && (
                            <p className="text-sm text-gray-700 mt-2">
                              {product.product_pricing.map(p => `${p.min_quantity}-${p.max_quantity} pcs: $${p.price}`).join(", ")}
                            </p>
                          )}
                          <div className="mt-4 pt-2 border-t border-gray-100 flex gap-2">
                            <Link href={`/products/${product.id}`} className="flex-1 flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg">
                              {t("products.viewDetails")}
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label={`Chat with ${supplierName}`}
                              onClick={() => handleChatClick(product.suppliers?.id)}
                            >
                              <MessageCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-4">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => handlePageChange(Math.max(1, page - 1))}>
                    <ChevronLeft className="w-4 h-4 mr-1" /> {t("products.prev")}
                  </Button>
                  <span className="text-sm text-gray-600">{t("products.pageOf", { page, total: totalPages })}</span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => handlePageChange(Math.min(totalPages, page + 1))}>
                    {t("products.next")} <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
