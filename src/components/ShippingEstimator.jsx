"use client";

import { useMemo, useState } from "react";
import { Calculator, Plane, Ship, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buildWhatsAppLink, captureUtmAttribution, trackConversion } from "@/lib/analytics";

// Indicative freight rates (USD) for instant lead estimates; final quote confirmed by sales.
const AIR_RATE_PER_KG = { dubai: 6.5, china: 9.5, uk: 8.5 };
const SEA_RATE_PER_CBM = { dubai: 220, china: 280, uk: 310 };
const TRANSIT_ETA = {
  dubai: { air: "3–5 business days", sea: "14–21 days" },
  china: { air: "7–10 business days", sea: "28–35 days" },
  uk: { air: "5–7 business days", sea: "25–32 days" },
};

export const ShippingEstimator = () => {
  const supabase = useMemo(() => createClient(), []);
  const [originHub, setOriginHub] = useState("china");
  const [method, setMethod] = useState("air");
  const [weightKg, setWeightKg] = useState("25");
  const [cbm, setCbm] = useState("1");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const numericWeight = Math.max(0, Number(weightKg) || 0);
  const numericCbm = Math.max(0, Number(cbm) || 0);
  const estimatedCostUsd =
    method === "air"
      ? Math.round(numericWeight * (AIR_RATE_PER_KG[originHub] || 8) * 100) / 100
      : Math.round(numericCbm * (SEA_RATE_PER_CBM[originHub] || 280) * 100) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      toast.error("Please fill in your name, email, and phone");
      return;
    }

    setSubmitting(true);
    const attribution = captureUtmAttribution();
    try {
      const { error } = await supabase.from("shipping_quotes").insert([
        {
          origin_hub: originHub,
          shipping_method: method,
          weight_kg: method === "air" ? numericWeight : null,
          cbm: method === "sea" ? numericCbm : null,
          estimated_cost_usd: estimatedCostUsd,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          notes: notes.trim() || null,
          utm_source: attribution.utm_source || null,
          utm_medium: attribution.utm_medium || null,
          utm_campaign: attribution.utm_campaign || null,
        },
      ]);
      if (error) throw error;

      trackConversion("shipping_quote_requested", {
        origin_hub: originHub,
        shipping_method: method,
        estimated_cost_usd: estimatedCostUsd,
        ...attribution,
      });

      fetch("/api/inquiries/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "shipping_quote",
          originHub,
          shippingMethod: method,
          weightKg: method === "air" ? numericWeight : null,
          cbm: method === "sea" ? numericCbm : null,
          estimatedCostUsd,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          message: notes.trim(),
        }),
      }).catch(() => {});

      toast.success("Quote request submitted! Our logistics team will contact you shortly.");
      setName("");
      setEmail("");
      setPhone("");
      setNotes("");
    } catch (err) {
      toast.error(err?.message || "Failed to submit quote request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="shipping-estimator" className="py-20 bg-paper border-t border-line">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 font-manifest text-[12px] text-freight-soft tracking-wide mb-3">
            <Calculator className="w-4 h-4" />
            INSTANT FREIGHT &amp; WHOLESALE QUOTE ESTIMATOR
          </div>
          <h2 className="font-display font-extrabold text-3xl md:text-4xl text-ink">
            Estimate Your Landed Shipping Cost
          </h2>
          <p className="text-text-2 mt-2 max-w-2xl mx-auto">
            Calculate an indicative air or sea freight rate from our Dubai, China, or UK hubs to Kenya &amp; East Africa and lock in your wholesale quote.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 bg-surface border border-line p-6 md:p-8 shadow-sm">
          {/* Left: Calculator */}
          <div className="lg:col-span-2 space-y-5 border-b lg:border-b-0 lg:border-r border-line pb-6 lg:pb-0 lg:pr-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-text-3 mb-2">
                Origin Hub
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["dubai", "china", "uk"].map((hub) => (
                  <button
                    key={hub}
                    type="button"
                    onClick={() => setOriginHub(hub)}
                    className={`py-2.5 text-sm font-semibold uppercase border transition-colors ${
                      originHub === hub
                        ? "bg-ink text-paper border-ink"
                        : "bg-paper text-ink border-line hover:border-ink"
                    }`}
                  >
                    {hub}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-text-3 mb-2">
                Freight Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod("air")}
                  className={`py-2.5 px-3 text-sm font-semibold border flex items-center justify-center gap-2 ${
                    method === "air"
                      ? "bg-ink text-paper border-ink"
                      : "bg-paper text-ink border-line hover:border-ink"
                  }`}
                >
                  <Plane className="w-4 h-4" /> Air Freight
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("sea")}
                  className={`py-2.5 px-3 text-sm font-semibold border flex items-center justify-center gap-2 ${
                    method === "sea"
                      ? "bg-ink text-paper border-ink"
                      : "bg-paper text-ink border-line hover:border-ink"
                  }`}
                >
                  <Ship className="w-4 h-4" /> Sea Freight
                </button>
              </div>
            </div>

            {method === "air" ? (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-text-3 mb-1.5" htmlFor="est-weight">
                  Estimated Weight (kg)
                </label>
                <Input
                  id="est-weight"
                  type="number"
                  min="1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="rounded-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-text-3 mb-1.5" htmlFor="est-cbm">
                  Estimated Volume (CBM)
                </label>
                <Input
                  id="est-cbm"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={cbm}
                  onChange={(e) => setCbm(e.target.value)}
                  className="rounded-none"
                />
              </div>
            )}

            <div className="bg-paper-dim border border-line p-4 space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wide text-text-3">
                Indicative Freight Estimate
              </div>
              <div className="font-display font-extrabold text-3xl text-freight">
                ${estimatedCostUsd.toLocaleString()} USD
              </div>
              <div className="text-xs text-text-2">
                Est. transit: {TRANSIT_ETA[originHub]?.[method]} · Includes hub consolidation
              </div>
            </div>
          </div>

          {/* Right: Lead Capture Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-4">
            <h3 className="font-display font-bold text-xl text-ink">
              Lock In Your Official Quote
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="rounded-none"
              />
              <Input
                type="tel"
                placeholder="Phone / WhatsApp (+254...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="rounded-none"
              />
            </div>
            <Input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="rounded-none"
            />
            <Textarea
              rows={3}
              placeholder="Cargo or wholesale product details (e.g. electronics, clothing, cartons)..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-none"
            />
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-ink hover:bg-ink/90 text-paper rounded-none h-11"
              >
                {submitting ? "Sending..." : "Request Official Quote"}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button asChild type="button" variant="outline" className="rounded-none h-11 border-emerald-600 text-emerald-700 hover:bg-emerald-50">
                <a
                  href={buildWhatsAppLink({
                    message: `Hi Highland Cargo, I'd like a ${method.toUpperCase()} freight quote from ${originHub.toUpperCase()} (${method === "air" ? `${numericWeight} kg` : `${numericCbm} CBM`}, est. $${estimatedCostUsd}).`,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackConversion("whatsapp_clicked", { source: "shipping_estimator", originHub, method })}
                >
                  Chat on WhatsApp
                </a>
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
