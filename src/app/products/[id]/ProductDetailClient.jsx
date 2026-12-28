'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from "@/components/auth-provider";
import { useProductStore } from "@/store/product-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, Globe, Leaf, ShieldCheck, Share2, Copy, Check, MessageSquareText } from "lucide-react";
import Image from 'next/image';
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const inquirySchema = z.object({
    name: z.string().min(2, "Please input your name"),
    email: z.string().email("Please input a valid email"),
    phone: z.string().min(5, "Please input your phone"),
    message: z.string().min(5, "Please input your message"),
});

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
    const { user } = useAuth();
    const supabase = useMemo(() => createClient(), []);

    const { publicProductDetails, fetchPublicProductById } = useProductStore();
    const cachedProduct = id ? publicProductDetails[id] : null;
    const [product, setProduct] = useState(cachedProduct || null);
    const [loading, setLoading] = useState(!cachedProduct);
    const [activeImage, setActiveImage] = useState(0);
    const [inquiryOpen, setInquiryOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(inquirySchema),
        defaultValues: { name: "", email: "", phone: "", message: "" },
    });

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

    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    const shareTitle = product ? `Check out ${product.name} on Highland Cargo` : "Highland Cargo Product";

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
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
            } catch {
                // User cancelled share sheet
            }
        } else {
            handleCopyLink();
        }
    };

    const onSubmitInquiry = async (vals) => {
        try {
            const { error } = await supabase.from("product_inquiries").insert([
                {
                    product_id: product.id,
                    product_name: product.name,
                    name: vals.name,
                    email: vals.email,
                    phone: vals.phone,
                    message: vals.message,
                    user_id: user?.id || null,
                },
            ]);
            if (error) throw error;
            toast.success("Inquiry submitted successfully");
            reset();
            setInquiryOpen(false);
        } catch (err) {
            toast.error(err?.message || "Failed to submit inquiry");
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
                                    >
                                        WhatsApp
                                    </a>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Facebook
                                    </a>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        X / Twitter
                                    </a>
                                </Button>
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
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

                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            <Button asChild size="lg" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20">
                                <a href="tel:+254707126666">Call Us · +254 707 126 666</a>
                            </Button>
                            <Button
                                type="button"
                                size="lg"
                                variant="outline"
                                className="flex-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                                onClick={() => setInquiryOpen(true)}
                            >
                                <MessageSquareText className="mr-2 h-4 w-4" />
                                Inquiry
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {inquiryOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="rounded shadow max-w-lg w-full">
                        <Dialog open={inquiryOpen} onOpenChange={setInquiryOpen}>
                            <DialogContent className="max-w-lg">
                                <DialogHeader>
                                    <DialogTitle>Product Inquiry — {product.name}</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleSubmit(onSubmitInquiry)} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-name">
                                            Name
                                        </label>
                                        <Input
                                            id="inquiry-name"
                                            placeholder="Please input your name"
                                            {...register("name")}
                                        />
                                        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-email">
                                            Email
                                        </label>
                                        <Input
                                            id="inquiry-email"
                                            type="email"
                                            placeholder="Please input your email"
                                            {...register("email")}
                                        />
                                        {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-phone">
                                            Phone
                                        </label>
                                        <Input
                                            id="inquiry-phone"
                                            type="tel"
                                            placeholder="Please input your phone"
                                            {...register("phone")}
                                        />
                                        {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-message">
                                            Message
                                        </label>
                                        <Textarea
                                            id="inquiry-message"
                                            rows={4}
                                            placeholder="Please input your message"
                                            {...register("message")}
                                        />
                                        {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message.message}</p>}
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <Button type="button" variant="outline" onClick={() => setInquiryOpen(false)}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white">
                                            {isSubmitting ? "Submitting..." : "Submit Inquiry"}
                                        </Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
            )}
        </div>
    );
}
