import { useState, useMemo } from "react";
import { formatPrice } from "../utils/currency";
import { SearchSortBar, PaginationBar } from "./TableControls";
import { Tag, Plus, Trash2 } from "lucide-react";

export default function AdminCouponsPanel({ coupons, onCreate, onDelete }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const filteredCoupons = useMemo(() => {
    let list = [...(coupons || [])];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((c) => (c.code || "").toLowerCase().includes(q));
    }
    const [sb, so] = sortBy.split(":");
    list.sort((a, b) => {
      const mul = so === "asc" ? 1 : -1;
      if (sb === "discountValue") return ((a.discountValue || 0) - (b.discountValue || 0)) * mul;
      if (sb === "usedCount") return ((a.usedCount || 0) - (b.usedCount || 0)) * mul;
      return (new Date(a.createdAt || 0) - new Date(b.createdAt || 0)) * mul;
    });
    return list;
  }, [coupons, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedCoupons = filteredCoupons.slice((safePage - 1) * pageSize, safePage * pageSize);
  const [form, setForm] = useState({
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: "0",
    expiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.discountValue) return;
    await onCreate(form);
    setForm((prev) => ({ ...prev, code: "", discountValue: "", minOrderAmount: "0" }));
  };

  return (
    <div className="space-y-6">
      {/* Create Coupon Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-red-500" />
          <h2 className="text-xl font-bold text-gray-900">Create Promo / Discount Coupon</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Coupon Code *</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="e.g. SAVE20"
              required
              className="w-full border rounded-lg px-3 py-2 text-sm uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Type</label>
            <select
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Discount Value *</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              placeholder="20"
              required
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Min Order Amount</label>
            <input
              type="number"
              min="0"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Expires On *</label>
            <input
              type="date"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              required
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-red-600 text-white px-5 py-2 rounded-lg font-semibold text-sm hover:bg-red-700"
          >
            <Plus className="w-4 h-4" /> Create Coupon
          </button>
        </div>
      </form>

      {/* Active Coupons List */}
      <div className="bg-white rounded-xl border p-6 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Active &amp; Past Coupons ({filteredCoupons.length})</h3>
        <SearchSortBar
          search={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search coupon code..."
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "createdAt:desc", label: "Newest First" },
            { value: "discountValue:desc", label: "Highest Discount" },
            { value: "usedCount:desc", label: "Most Used" },
          ]}
        />
        {pagedCoupons.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">No coupons found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-gray-500 text-xs uppercase bg-gray-50">
                  <th className="p-3">Code</th>
                  <th className="p-3">Discount</th>
                  <th className="p-3">Min Spend</th>
                  <th className="p-3">Uses</th>
                  <th className="p-3">Expires</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pagedCoupons.map((c) => (
                  <tr key={c._id}>
                    <td className="p-3 font-mono font-bold text-gray-900">{c.code}</td>
                    <td className="p-3 font-semibold text-green-600">
                      {c.discountType === "percentage" ? `${c.discountValue}%` : formatPrice(c.discountValue)}
                    </td>
                    <td className="p-3">{formatPrice(c.minOrderAmount || 0)}</td>
                    <td className="p-3">{c.usedCount || 0}</td>
                    <td className="p-3 text-gray-500">
                      {new Date(c.expiresAt).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => onDelete(c._id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                        title="Delete coupon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar
              page={safePage}
              pages={totalPages}
              total={filteredCoupons.length}
              onPageChange={setPage}
              itemLabel="coupons"
            />
          </div>
        )}
      </div>
    </div>
  );
}
