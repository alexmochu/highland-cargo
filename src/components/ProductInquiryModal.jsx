"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { captureUtmAttribution, trackConversion } from "@/lib/analytics";

const inquirySchema = z.object({
  name: z.string().min(2, "Please input your name"),
  email: z.string().email("Please input a valid email"),
  phone: z.string().min(5, "Please input your phone"),
  quantity: z.string().optional(),
  message: z.string().min(5, "Please input your message"),
});

export default function ProductInquiryModal({ isOpen, onClose, product }) {
  const supabase = useMemo(() => createClient(), []);
  const { user, profile } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(inquirySchema),
    defaultValues: { name: "", email: "", phone: "", quantity: "", message: "" },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        name: profile?.full_name || "",
        email: user?.email || profile?.email || "",
        phone: "",
        quantity: "",
        message: "",
      });
    }
  }, [isOpen, profile, user, reset]);

  if (!isOpen || !product) return null;

  const onSubmitInquiry = async (vals) => {
    const attribution = captureUtmAttribution();
    try {
      const { error } = await supabase.from("product_inquiries").insert([
        {
          product_id: product.id,
          product_name: product.name,
          name: vals.name,
          email: vals.email,
          phone: vals.phone,
          quantity: vals.quantity || null,
          message: vals.message,
          user_id: user?.id || null,
          utm_source: attribution.utm_source || null,
          utm_medium: attribution.utm_medium || null,
          utm_campaign: attribution.utm_campaign || null,
          referrer: attribution.referrer || null,
        },
      ]);
      if (error) throw error;

      trackConversion("inquiry_submitted", {
        product_id: product.id,
        product_name: product.name,
        region: product.region || "",
        quantity: vals.quantity || "",
        ...attribution,
      });

      fetch("/api/inquiries/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "product_inquiry",
          productName: product.name,
          name: vals.name,
          email: vals.email,
          phone: vals.phone,
          quantity: vals.quantity,
          message: vals.message,
        }),
      }).catch(() => {});

      toast.success("Inquiry submitted successfully");
      reset();
      onClose();
    } catch (err) {
      toast.error(err?.message || "Failed to submit inquiry");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="rounded shadow max-w-lg w-full">
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Wholesale Inquiry — {product.name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmitInquiry)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-name">
                  Name
                </label>
                <Input id="inquiry-name" placeholder="Please input your name" {...register("name")} />
                {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-email">
                    Email
                  </label>
                  <Input id="inquiry-email" type="email" placeholder="Please input your email" {...register("email")} />
                  {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-phone">
                    Phone / WhatsApp
                  </label>
                  <Input id="inquiry-phone" type="tel" placeholder="Please input your phone" {...register("phone")} />
                  {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-quantity">
                  Estimated Quantity (optional)
                </label>
                <Input id="inquiry-quantity" placeholder="e.g. 50 pcs / 2 cartons" {...register("quantity")} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="inquiry-message">
                  Message
                </label>
                <Textarea id="inquiry-message" rows={3} placeholder="Please input your message" {...register("message")} />
                {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message.message}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onClose}>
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
  );
}
