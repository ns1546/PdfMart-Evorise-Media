import { useState, useMemo } from "react";
import { formatPrice } from "../utils/currency";
import { SearchSortBar, PaginationBar } from "./TableControls";
import { Mail, Phone, Trash2, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";

const FUNNEL_STEPS = [
  { key: "visit", label: "Store Visits" },
  { key: "product_view", label: "Product Views" },
  { key: "add_to_cart", label: "Added to Cart" },
  { key: "checkout_started", label: "Checkout Started" },
  { key: "shipping_filled", label: "Shipping Filled" },
  { key: "payment_selected", label: "Payment Selected" },
  { key: "order_completed", label: "Order Completed" },
];

export default function AdminFunnelPanel({ funnelData, onUpdateStatus, onDelete }) {
  const [search, setSearch] = useState("");
  const [stepFilter, setStepFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { funnelCounts = {}, dropOffs = [], siteErrors = [] } = funnelData || {};

  const filteredDropOffs = useMemo(() => {
    let list = [...dropOffs];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (d) =>
          (d.customerName || "").toLowerCase().includes(q) ||
          (d.customerEmail || "").toLowerCase().includes(q) ||
          (d.customerPhone || "").toLowerCase().includes(q) ||
          (d.errorMessage || "").toLowerCase().includes(q)
      );
    }
    if (stepFilter) {
      list = list.filter((d) => (d.furthestStep || d.step) === stepFilter);
    }
    if (statusFilter) {
      list = list.filter((d) => (d.adminStatus || "pending") === statusFilter);
    }
    const [sb, so] = sortBy.split(":");
    list.sort((a, b) => {
      const mul = so === "asc" ? 1 : -1;
      if (sb === "cartValue") return ((a.cartValue || 0) - (b.cartValue || 0)) * mul;
      return (new Date(a.createdAt) - new Date(b.createdAt)) * mul;
    });
    return list;
  }, [dropOffs, search, stepFilter, statusFilter, sortBy]);

  if (!funnelData) {
    return (
      <div className="bg-white rounded-xl border p-8 text-center text-gray-500">
        Loading customer funnel &amp; drop-off tracking...
      </div>
    );
  }

  const maxCount = Math.max(1, ...FUNNEL_STEPS.map((s) => funnelCounts[s.key] || 0));
  const totalPages = Math.max(1, Math.ceil(filteredDropOffs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedDropOffs = filteredDropOffs.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6">
      {/* Conversion Funnel */}
      <div className="bg-white rounded-xl border p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Customer Journey Funnel</h2>
            <p className="text-sm text-gray-500">
              See exactly how many customers progress through each step and where they drop off.
            </p>
          </div>
          {funnelCounts.order_failed > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              {funnelCounts.order_failed} Failed Order Attempts
            </span>
          )}
        </div>

        <div className="space-y-3">
          {FUNNEL_STEPS.map((step, idx) => {
            const count = funnelCounts[step.key] || 0;
            const pct = Math.round((count / maxCount) * 100);
            const prevCount = idx > 0 ? funnelCounts[FUNNEL_STEPS[idx - 1].key] || 0 : count;
            const dropPct =
              idx > 0 && prevCount > 0 ? Math.max(0, Math.round(((prevCount - count) / prevCount) * 100)) : 0;

            return (
              <div key={step.key} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                    {idx > 0 && <ArrowRight className="w-3.5 h-3.5 text-gray-400" />}
                    {step.label}
                  </span>
                  <div className="flex items-center gap-3">
                    {idx > 0 && prevCount > 0 && (
                      <span className="text-xs text-red-600 font-medium">-{dropPct}% drop</span>
                    )}
                    <span className="font-bold text-gray-900">{count} sessions</span>
                  </div>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      step.key === "order_completed" ? "bg-green-500" : "bg-red-500"
                    }`}
                    style={{ width: `${Math.max(count > 0 ? 4 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Website Errors & Customer Problems Alert Panel */}
      <div className="bg-white rounded-xl border border-red-100 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Live Website Errors &amp; Customer Problems ({siteErrors.length})
            </h3>
            <p className="text-xs text-gray-500">
              Automatically logs API failures (401, 404, 500, Network), checkout errors, and runtime issues with customer details.
            </p>
          </div>
        </div>

        {siteErrors.length === 0 ? (
          <div className="py-6 text-center text-sm text-green-700 bg-green-50 rounded-lg border border-green-100">
            All clear — no website errors reported!
          </div>
        ) : (
          <div className="overflow-x-auto border rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-red-50 text-red-900 border-b font-bold">
                <tr>
                  <th className="p-2.5">#</th>
                  <th className="p-2.5">Problem / Error</th>
                  <th className="p-2.5">Page / Section / API</th>
                  <th className="p-2.5">Customer Details</th>
                  <th className="p-2.5">Date &amp; Time</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {siteErrors.slice(0, 30).map((err, idx) => (
                  <tr key={err._id} className="hover:bg-red-50/30">
                    <td className="p-2.5 font-bold text-gray-500">{idx + 1}</td>
                    <td className="p-2.5 max-w-xs">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-bold mr-1.5">
                        {err.httpStatus ? `HTTP ${err.httpStatus}` : err.step === "order_failed" ? "Order Fail" : "UI Error"}
                      </span>
                      <span className="font-semibold text-gray-900">{err.errorMessage || "Unknown error"}</span>
                    </td>
                    <td className="p-2.5 text-gray-700">
                      <div className="font-semibold">{err.page || "/"}</div>
                      {err.lastSection && <div className="text-[11px] text-gray-500">Section: {err.lastSection}</div>}
                      {err.apiEndpoint && <div className="font-mono text-[10px] text-gray-400">{err.apiEndpoint}</div>}
                    </td>
                    <td className="p-2.5 text-gray-700">
                      <div className="font-semibold">{err.customerName || "Guest"}</div>
                      {err.customerEmail && <div className="text-[11px] text-gray-500">{err.customerEmail}</div>}
                      {err.customerPhone && <div className="text-[11px] text-gray-500">{err.customerPhone}</div>}
                    </td>
                    <td className="p-2.5 text-gray-600 whitespace-nowrap">
                      <div>{new Date(err.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</div>
                      <div className="text-[11px] text-gray-400">{new Date(err.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}</div>
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDelete(err._id)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                        title="Dismiss error"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Drop-offs & Recovery Actions */}
      <div className="bg-white rounded-xl border p-6 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 mb-1">
          Abandoned Carts &amp; Failed Orders ({filteredDropOffs.length})
        </h3>
        <p className="text-xs text-gray-500 mb-4">
          Customers who added items or started checkout but did not complete their order. Reach out or mark recovered.
        </p>

        <SearchSortBar
          search={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by customer name, email, phone, or error..."
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "createdAt:desc", label: "Newest Drop-offs" },
            { value: "createdAt:asc", label: "Oldest Drop-offs" },
            { value: "cartValue:desc", label: "Highest Cart Value" },
            { value: "cartValue:asc", label: "Lowest Cart Value" },
          ]}
          filters={
            <>
              <select
                value={stepFilter}
                onChange={(e) => {
                  setStepFilter(e.target.value);
                  setPage(1);
                }}
                className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="">All Steps</option>
                <option value="add_to_cart">Add to Cart</option>
                <option value="checkout_started">Checkout Started</option>
                <option value="shipping_filled">Shipping Filled</option>
                <option value="payment_selected">Payment Selected</option>
                <option value="order_failed">Order Failed</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="contacted">Contacted</option>
                <option value="recovered">Recovered</option>
                <option value="ignored">Ignored</option>
              </select>
            </>
          }
        />

        {pagedDropOffs.length === 0 ? (
          <div className="py-8 text-center text-gray-500 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
            <p className="text-sm">No matching drop-offs!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-4">Customer &amp; Date/Time</th>
                  <th className="py-2 pr-4">Dropped At / Last Action</th>
                  <th className="py-2 pr-4">Cart Value</th>
                  <th className="py-2 pr-4">Items / Error</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedDropOffs.map((d, idx) => (
                  <tr key={d._id} className="border-b last:border-0 align-top">
                    <td className="py-3 pr-3 font-bold text-gray-500 text-xs">
                      {(safePage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-gray-900">{d.customerName || "Guest Visitor"}</p>
                      {d.customerEmail && <p className="text-xs text-gray-500">{d.customerEmail}</p>}
                      {d.customerPhone && <p className="text-xs text-gray-500">{d.customerPhone}</p>}
                      <p className="text-[11px] text-gray-400 mt-0.5 whitespace-nowrap">
                        {new Date(d.createdAt).toLocaleString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize inline-block ${
                          d.step === "order_failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {(d.furthestStep || d.step).replace(/_/g, " ")}
                      </span>
                      {(d.page || d.lastSection || d.lastAction) && (
                        <div className="mt-1 text-[11px] text-gray-500 space-y-0.5">
                          {d.page && <div>Page: <span className="font-mono">{d.page}</span></div>}
                          {d.lastSection && <div>Section: <span className="font-semibold">{d.lastSection}</span></div>}
                          {d.lastAction && <div>Last: <span className="font-semibold">{d.lastAction.replace(/_/g, " ")}</span></div>}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-bold text-gray-900">
                      {formatPrice(d.cartValue || 0)}
                    </td>
                    <td className="py-3 pr-4 max-w-xs">
                      {d.cartItemsSummary?.length > 0 && (
                        <ul className="text-xs text-gray-600 space-y-0.5">
                          {d.cartItemsSummary.map((item, i) => (
                            <li key={i}>
                              {item.name} × {item.quantity}
                            </li>
                          ))}
                        </ul>
                      )}
                      {d.errorMessage && (
                        <p className="text-xs text-red-600 mt-1 font-medium">Error: {d.errorMessage}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={d.adminStatus || "pending"}
                        onChange={(e) => onUpdateStatus(d._id, { adminStatus: e.target.value })}
                        className="border rounded-lg px-2 py-1 text-xs font-semibold bg-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="contacted">Contacted</option>
                        <option value="recovered">Recovered</option>
                        <option value="ignored">Ignored</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        {d.customerEmail && (
                          <a
                            href={`mailto:${d.customerEmail}?subject=Complete%20Your%20Order&body=Hi%20${encodeURIComponent(
                              d.customerName || "there"
                            )},%20we%20noticed%20you%20left%20items%20in%20your%20cart.%20Let%20us%20know%20if%20you%20need%20help!`}
                            onClick={() => onUpdateStatus(d._id, { adminStatus: "contacted" })}
                            className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                            title="Email Customer"
                          >
                            <Mail className="w-4 h-4" />
                          </a>
                        )}
                        {d.customerPhone && (
                          <a
                            href={`tel:${d.customerPhone}`}
                            onClick={() => onUpdateStatus(d._id, { adminStatus: "contacted" })}
                            className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                            title="Call Customer"
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => onDelete(d._id)}
                          className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar
              page={safePage}
              pages={totalPages}
              total={filteredDropOffs.length}
              onPageChange={setPage}
              itemLabel="drop-offs"
            />
          </div>
        )}
      </div>
    </div>
  );
}
