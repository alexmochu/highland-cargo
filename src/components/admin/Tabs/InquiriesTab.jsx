"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import Pagination from "@/components/ui/pagination";
import { Trash2, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import * as svc from "@/services/adminService";

const STATUS_BADGE = {
  new: "bg-blue-100 text-blue-800",
  contacted: "bg-amber-100 text-amber-800",
  closed: "bg-emerald-100 text-emerald-800",
};

export default function InquiriesTab() {
  const [inquiries, setInquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const pageSize = 10;

  const load = useCallback(async (targetPage = page) => {
    setLoading(true);
    try {
      const { data, count } = await svc.fetchProductInquiries({ page: targetPage, pageSize });
      setInquiries(data);
      setTotal(count);
    } catch (err) {
      toast.error(err?.message || "Failed to load inquiries");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const handleStatusChange = async (id, status) => {
    const backup = inquiries;
    setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    try {
      await svc.updateProductInquiryStatus(id, status);
      toast.success("Inquiry status updated");
    } catch (err) {
      setInquiries(backup);
      toast.error(err?.message || "Failed to update inquiry status");
    }
  };

  const handleDelete = async (id) => {
    const backup = inquiries;
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    setTotal((t) => Math.max(0, t - 1));
    try {
      await svc.deleteProductInquiry(id);
      toast.success("Inquiry deleted");
    } catch (err) {
      setInquiries(backup);
      toast.error(err?.message || "Failed to delete inquiry");
    }
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>Product Inquiries ({total})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border border-line overflow-x-auto">
          <table className="hc-table w-full">
            <thead>
              <tr>
                <th>Product</th>
                <th>Name</th>
                <th>Contact</th>
                <th>Message</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && inquiries.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-text-3 py-8">
                    No product inquiries yet.
                  </td>
                </tr>
              )}
              {!loading &&
                inquiries.map((inq) => {
                  const productLabel = inq.products?.name || inq.product_name || "Deleted product";
                  return (
                    <tr key={inq.id}>
                      <td>
                        {inq.product_id ? (
                          <Link href={`/products/${inq.product_id}`} className="text-freight hover:underline font-medium">
                            {productLabel}
                          </Link>
                        ) : (
                          <span>{productLabel}</span>
                        )}
                      </td>
                      <td className="font-medium">{inq.name}</td>
                      <td>
                        <div className="flex flex-col gap-1 text-xs">
                          <a href={`mailto:${inq.email}`} className="inline-flex items-center gap-1 hover:underline">
                            <Mail className="w-3.5 h-3.5 text-text-3" />
                            {inq.email}
                          </a>
                          <a href={`tel:${inq.phone}`} className="inline-flex items-center gap-1 hover:underline">
                            <Phone className="w-3.5 h-3.5 text-text-3" />
                            {inq.phone}
                          </a>
                        </div>
                      </td>
                      <td className="max-w-xs whitespace-pre-wrap text-sm text-text-2">{inq.message}</td>
                      <td>
                        <Select value={inq.status || "new"} onValueChange={(v) => handleStatusChange(inq.id, v)}>
                          <SelectTrigger className={`w-32 h-8 text-xs font-semibold ${STATUS_BADGE[inq.status] || ""}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-white">
                            <SelectItem value="new">New</SelectItem>
                            <SelectItem value="contacted">Contacted</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="text-xs text-text-3 whitespace-nowrap">
                        {inq.created_at ? new Date(inq.created_at).toLocaleString() : "-"}
                      </td>
                      <td>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(inq.id)} aria-label="Delete inquiry">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              {loading && (
                <tr>
                  <td colSpan={7}>Loading…</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} total={total} pageSize={pageSize} onPageChange={setPage} />
      </CardContent>
    </Card>
  );
}
