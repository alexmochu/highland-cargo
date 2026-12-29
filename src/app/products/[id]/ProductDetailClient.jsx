'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useProductStore } from "@/store/product-store";
import { Button } from "@/components/ui/button";
import ProductInquiryModal from "@/components/ProductInquiryModal";
import { buildWhatsAppLink, trackConversion } from "@/lib/analytics";
import { ChevronLeft, Globe, Leaf, ShieldCheck, Share2, Copy, Check, MessageSquareText, MessageCircle, Clock, CreditCard } from "lucide-react";
import Image from 'next/image';
import { toast } from "sonner";

export default function ProductDetailClient() {
    return (
        <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
            <ProductDetailContent />
        </Suspense>
    );
}

function ProductDetailContent() {
    const { id } = useParams();
    const router = useRouter();
    const supabase = useMemo(() => createClient(), []);

    const { publicProductDetails, fetchPublicProductById } = useProductStore();
    const cachedProduct = id ? publicProductDetails[id] : null;
    const [product, setProduct] = useState(cachedProduct || null);
    const [loading, setLoading] = useState(!cachedProduct);
    const [activeImage, setActiveImage] = useState(0);
    const [inquiryOpen, setInquiryOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!id) return;
        let cancelled = false;

        (async () => {
            if (cachedProduct) {
                setProduct(cachedProduct);
                setLoading(false);
                return;
            }
            setLoading(true);
            const data = await fetchPublicProductById(supabase, id);
            if (!cancelled) {
                if (data) setProduct(data);
                setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [id, supabase, cachedProduct, fetchPublicProductById]);

    useEffect(() => {
        if (product?.id) {
            trackConversion("product_viewed", {
                product_id: product.id,
                product_name: product.name,
                region: product.region || "",
                category: product.product_categories?.name || "",
            });
        }
    }, [product?.id, product?.name, product?.region, product?.product_categories?.name]);

    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    const shareTitle = product ? `Check out ${product.name} (Wholesale) on Highland Cargo Africa` : "Highland Cargo Product";

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            trackConversion("product_shared", { channel: "copy_link", product_id: product?.id, product_name: product?.name });
            toast.success("Product link copied");
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error("Failed to copy link");
        }
    };

    const handleNativeShare = async () => {
        if (typeof navigator !== "undefined" && navigator.share) {
            try {
                await navigator.share({ title: product?.name, text: shareTitle, url: shareUrl });
                trackConversion("product_shared", { channel: "native", product_id: product?.id, product_name: product?.name });
            } catch {
                // User cancelled share sheet
            }
        } else {
            handleCopyLink();
        }
    };

    if (loading) return <div className="min-h-screen grid place-items-center">Loading product details...</div>;
    if (!product) return <div className="min-h-screen grid place-items-center">Product not found</div>;

    const supplierName = product.suppliers?.name || "Highland Cargo";

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <Button variant="ghost" className="mb-6" onClick={() => router.back()}>
                    <ChevronLeft className="mr-2 h-4 w-4" /> Back to Products
                </Button>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 bg-white rounded-2xl shadow-sm p-6 lg:p-10">
                    {/* Image Gallery */}
                    <div className="space-y-4">
                        <div className="relative aspect-square overflow-hidden rounded-xl border bg-gray-100">
                            {product.product_images?.length > 0 ? (
                                <Image
                                    src={product.product_images[activeImage]?.image_url}
                                    alt={product.name}
                                    fill
                                    className="object-cover"
                                />
                            ) : (
                                <Image src="/highland-cargo.png" alt={product.name} fill className="object-contain p-8" />
                            )}
                        </div>
                        {product.product_images?.length > 1 && (
                            <div className="flex gap-4 overflow-x-auto pb-2">
                                {product.product_images.map((img, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setActiveImage(idx)}
                                        className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all ${activeImage === idx ? 'border-blue-600 ring-2 ring-blue-100' : 'border-transparent opacity-70 hover:opacity-100'
                                            }`}
                                    >
                                        <Image src={img.image_url} alt="" fill className="object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Product Info */}
                    <div className="space-y-8">
                        <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium uppercase tracking-wide">
                                    {product.product_categories?.name || "Uncategorized"}
                                </span>
                                {product.region && (
                                    <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium uppercase tracking-wide">
                                        {product.region}
                                    </span>
                                )}
                                <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold uppercase tracking-wide">
                                    Wholesale Available
                                </span>
                            </div>
                            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{product.name}</h1>
                            <p className="text-lg text-gray-500 mt-2">by {supplierName}</p>
                        </div>

                        <div className="prose prose-blue text-gray-600 max-w-none">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
                            <p className="whitespace-pre-wrap leading-relaxed">{product.description}</p>
                        </div>

                        {product.product_pricing?.length > 0 && (
                            <div className="bg-blue-50/50 rounded-xl p-6 border border-blue-100">
                                <h3 className="font-semibold text-gray-900 mb-4">Pricing Values</h3>
                                <div className="space-y-3">
                                    {product.product_pricing.map((p, i) => (
                                        <div key={i} className="flex justify-between items-center py-2 border-b border-blue-100 last:border-0">
                                            <span className="text-gray-600 font-medium">{p.min_quantity} - {p.max_quantity} pcs</span>
                                            <span className="text-xl font-bold text-blue-700">${p.price}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Product Highlights */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3">
                                <Globe className="h-5 w-5 text-blue-600 shrink-0" />
                                <span className="text-sm font-medium text-gray-800">Worldwide shipping</span>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3">
                                <Leaf className="h-5 w-5 text-emerald-600 shrink-0" />
                                <span className="text-sm font-medium text-gray-800">Sustainably made</span>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3">
                                <ShieldCheck className="h-5 w-5 text-indigo-600 shrink-0" />
                                <span className="text-sm font-medium text-gray-800">Secure payments</span>
                            </div>
                        </div>

                        {/* Transit & Payment Trust Strip */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-600 bg-blue-50/40 border border-blue-100 rounded-xl p-4">
                            <div className="flex items-start gap-2.5">
                                <Clock className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-gray-900">Fast Hub Dispatch</p>
                                    <p>Dubai 3–5d air · UK 5–7d air · China 7–10d air / 30d sea</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                                <CreditCard className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-gray-900">Flexible Wholesale Payments</p>
                                    <p>M-Pesa · Bank Transfer · Card (Paystack) · Verified Inspection</p>
                                </div>
                            </div>
                        </div>

                        {/* Social Media Sharing */}
                        <div className="pt-2 border-t border-gray-100">
                            <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                <Share2 className="h-4 w-4 text-gray-500" />
                                Share this product
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://wa.me/?text=${encodeURIComponent(`${shareTitle} ${shareUrl}`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => trackConversion("product_shared", { channel: "whatsapp", product_id: product.id })}
                                    >
                                        WhatsApp
                                    </a>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => trackConversion("product_shared", { channel: "facebook", product_id: product.id })}
                                    >
                                        Facebook
                                    </a>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => trackConversion("product_shared", { channel: "twitter", product_id: product.id })}
                                    >
                                        X / Twitter
                                    </a>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => trackConversion("product_shared", { channel: "linkedin", product_id: product.id })}
                                    >
                                        LinkedIn
                                    </a>
                                </Button>
                                <Button type="button" size="sm" variant="outline" onClick={handleCopyLink}>
                                    {copied ? <Check className="h-4 w-4 mr-1.5 text-emerald-600" /> : <Copy className="h-4 w-4 mr-1.5" />}
                                    {copied ? "Copied" : "Copy link"}
                                </Button>
                                {typeof navigator !== "undefined" && navigator.share && (
                                    <Button type="button" size="sm" variant="outline" onClick={handleNativeShare}>
                                        <Share2 className="h-4 w-4 mr-1.5" />
                                        Share
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-4">
                            <Button
                                type="button"
                                size="lg"
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
                                onClick={() => {
                                    trackConversion("inquiry_opened", { product_id: product.id, product_name: product.name });
                                    setInquiryOpen(true);
                                }}
                            >
                                <MessageSquareText className="mr-2 h-4 w-4" />
                                Inquiry
                            </Button>
                            <Button asChild size="lg" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20">
                                <a
                                    href={buildWhatsAppLink({
                                        message: `Hi Highland Cargo, I'm interested in wholesale pricing for "${product.name}" (${shareUrl}).`,
                                    })}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => trackConversion("whatsapp_clicked", { product_id: product.id, product_name: product.name })}
                                >
                                    <MessageCircle className="mr-2 h-4 w-4" />
                                    WhatsApp Order
                                </a>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="border-gray-300 text-gray-800 hover:bg-gray-50">
                                <a
                                    href="tel:+254707126666"
                                    onClick={() => trackConversion("call_clicked", { product_id: product.id, product_name: product.name })}
                                >
                                    Call +254 707 126 666
                                </a>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <ProductInquiryModal
                isOpen={inquiryOpen}
                onClose={() => setInquiryOpen(false)}
                product={product}
            />
        </div>
    );
}
