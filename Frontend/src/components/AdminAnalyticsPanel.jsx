import { formatPrice } from "../utils/currency";
import { TrendingUp, DollarSign, ShoppingBag, Percent, FileText, Package } from "lucide-react";

export default function AdminAnalyticsPanel({ analytics }) {
  if (!analytics) {
    return (
      <div className="bg-white rounded-xl border p-8 text-center text-gray-500">
        Loading profit &amp; store analytics...
      </div>
    );
  }

  const { profitSummary = {}, dailyTrend = [], topProducts = [], paymentBreakdown = [] } = analytics;

  return (
    <div className="space-y-6">
      {/* Profit KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
            <span>Gross Revenue</span>
            <DollarSign className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatPrice(profitSummary.totalRevenue || 0)}</p>
          <p className="text-xs text-gray-500 mt-1">{profitSummary.totalOrders || 0} active orders</p>
        </div>

        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
            <span>Total Product Cost</span>
            <ShoppingBag className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatPrice(profitSummary.totalCost || 0)}</p>
          <p className="text-xs text-gray-500 mt-1">Cost of goods sold (COGS)</p>
        </div>

        <div className="bg-white rounded-xl border p-5 shadow-sm border-green-200 bg-green-50/30">
          <div className="flex items-center justify-between text-sm text-green-700 font-semibold mb-2">
            <span>Net Profit</span>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-2xl font-extrabold text-green-700">{formatPrice(profitSummary.totalNetProfit || 0)}</p>
          <p className="text-xs text-green-600 mt-1">
            Paid Net Profit: {formatPrice(profitSummary.paidNetProfit || 0)}
          </p>
        </div>

        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
            <span>Profit Margin</span>
            <Percent className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{profitSummary.profitMarginPct || 0}%</p>
          <p className="text-xs text-gray-500 mt-1">
            Avg Order: {formatPrice(profitSummary.avgOrderValue || 0)}
          </p>
        </div>
      </div>

      {/* Digital vs Physical + Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Order Types (Digital vs Physical)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
              <div className="flex items-center gap-2 text-purple-700 font-semibold text-sm">
                <FileText className="w-4 h-4" /> Digital Orders
              </div>
              <p className="text-2xl font-bold text-purple-900 mt-2">{profitSummary.digitalOrdersCount || 0}</p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
                <Package className="w-4 h-4" /> Physical Orders
              </div>
              <p className="text-2xl font-bold text-blue-900 mt-2">{profitSummary.physicalOrdersCount || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Payment Method Breakdown</h3>
          {paymentBreakdown.length === 0 ? (
            <p className="text-sm text-gray-500">No orders yet.</p>
          ) : (
            <div className="space-y-3">
              {paymentBreakdown.map((pm) => (
                <div key={pm.method} className="flex items-center justify-between text-sm border-b pb-2 last:border-0">
                  <span className="font-semibold capitalize">{pm.method}</span>
                  <div className="text-right">
                    <span className="font-bold text-gray-900">{formatPrice(pm.revenue)}</span>
                    <span className="text-xs text-gray-500 ml-2">({pm.count} orders)</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Profitable Products */}
      <div className="bg-white rounded-xl border p-6 shadow-sm">
        <h3 className="font-bold text-gray-900 mb-4">Product Profit &amp; Margin Breakdown</h3>
        {topProducts.length === 0 ? (
          <p className="text-sm text-gray-500">No product sales recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Units</th>
                  <th className="py-2 pr-4">Revenue</th>
                  <th className="py-2 pr-4">Cost</th>
                  <th className="py-2 pr-4">Net Profit</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, idx) => (
                  <tr key={idx} className="border-b last:border-0">
                    <td className="py-2.5 pr-4 font-medium text-gray-900">{p.name}</td>
                    <td className="py-2.5 pr-4 capitalize">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${p.productType === "digital" ? "bg-purple-100 text-purple-700" : "bg-gray-100 text-gray-700"}`}>
                        {p.productType}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">{p.unitsSold}</td>
                    <td className="py-2.5 pr-4">{formatPrice(p.revenue)}</td>
                    <td className="py-2.5 pr-4 text-gray-500">{formatPrice(p.cost)}</td>
                    <td className="py-2.5 pr-4 font-bold text-green-600">{formatPrice(p.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Daily Trend */}
      <div className="bg-white rounded-xl border p-6 shadow-sm">
        <h3 className="font-bold text-gray-900 mb-4">Daily Revenue &amp; Profit (Last 14 Active Days)</h3>
        {dailyTrend.length === 0 ? (
          <p className="text-sm text-gray-500">No daily data yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Orders</th>
                  <th className="py-2 pr-4">Revenue</th>
                  <th className="py-2 pr-4">Cost</th>
                  <th className="py-2 pr-4">Net Profit</th>
                </tr>
              </thead>
              <tbody>
                {dailyTrend.map((d) => (
                  <tr key={d.date} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium">{d.date}</td>
                    <td className="py-2 pr-4">{d.orders}</td>
                    <td className="py-2 pr-4">{formatPrice(d.revenue)}</td>
                    <td className="py-2 pr-4 text-gray-500">{formatPrice(d.cost)}</td>
                    <td className="py-2 pr-4 font-bold text-green-600">{formatPrice(d.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
