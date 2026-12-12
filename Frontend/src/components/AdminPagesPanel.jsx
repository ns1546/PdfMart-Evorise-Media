import { useState, useMemo } from "react";
import { uploadFileToStorage } from "../services/storageService";
import { SearchSortBar, PaginationBar } from "./TableControls";
import { toast } from "react-toastify";
import { FilePlus2, Edit, Trash2, ExternalLink, Upload, X } from "lucide-react";

const EMPTY_PAGE = {
  title: "",
  slug: "",
  subtitle: "",
  bannerImageUrl: "",
  content: "",
  ctaText: "",
  ctaLink: "",
  showInNavbar: false,
  showInFooter: true,
  isPublished: true,
};

export default function AdminPagesPanel({ pages, onCreate, onUpdate, onDelete }) {
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PAGE);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [pageNum, setPageNum] = useState(1);
  const pageSize = 20;

  const filteredPages = useMemo(() => {
    let list = [...(pages || [])];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (pg) =>
          (pg.title || "").toLowerCase().includes(q) ||
          (pg.slug || "").toLowerCase().includes(q)
      );
    }
    const [sb, so] = sortBy.split(":");
    list.sort((a, b) => {
      const mul = so === "asc" ? 1 : -1;
      if (sb === "title") return (a.title || "").localeCompare(b.title || "") * mul;
      return (new Date(a.createdAt || 0) - new Date(b.createdAt || 0)) * mul;
    });
    return list;
  }, [pages, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPages.length / pageSize));
  const safePage = Math.min(pageNum, totalPages);
  const pagedList = filteredPages.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_PAGE);
    setShowModal(true);
  };

  const openEdit = (pg) => {
    setEditing(pg);
    setForm({
      title: pg.title || "",
      slug: pg.slug || "",
      subtitle: pg.subtitle || "",
      bannerImageUrl: pg.bannerImageUrl || "",
      content: pg.content || "",
      ctaText: pg.ctaText || "",
      ctaLink: pg.ctaLink || "",
      showInNavbar: !!pg.showInNavbar,
      showInFooter: pg.showInFooter !== undefined ? pg.showInFooter : true,
      isPublished: pg.isPublished !== undefined ? pg.isPublished : true,
    });
    setShowModal(true);
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadFileToStorage(file, "pages");
      setForm((prev) => ({ ...prev, bannerImageUrl: url }));
      toast.success("Banner image uploaded!");
    } catch {
      toast.error("Failed to upload banner");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editing) {
      await onUpdate(editing._id, form);
    } else {
      await onCreate(form);
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Custom Pages Builder</h2>
          <p className="text-sm text-gray-500">
            Create new landing pages, guides, policies, or promotional pages, and place them in the Navbar or Footer.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-red-600 text-white px-4 py-2.5 rounded-lg font-semibold text-sm hover:bg-red-700"
        >
          <FilePlus2 className="w-4 h-4" /> Create New Page
        </button>
      </div>

      <div className="bg-white rounded-xl border p-6 shadow-sm">
        <SearchSortBar
          search={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPageNum(1);
          }}
          searchPlaceholder="Search page title or URL slug..."
          sortValue={sortBy}
          onSortChange={setSortBy}
          sortOptions={[
            { value: "createdAt:desc", label: "Newest Pages" },
            { value: "title:asc", label: "Title A-Z" },
            { value: "title:desc", label: "Title Z-A" },
          ]}
        />
        {pagedList.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">No custom pages found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs uppercase text-gray-500 bg-gray-50">
                  <th className="p-3">Title</th>
                  <th className="p-3">URL Slug</th>
                  <th className="p-3">Placement</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pagedList.map((pg) => (
                  <tr key={pg._id} className="hover:bg-gray-50">
                    <td className="p-3 font-semibold text-gray-900">{pg.title}</td>
                    <td className="p-3 font-mono text-xs text-blue-600">
                      <a
                        href={`/p/${pg.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        /p/{pg.slug} <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="p-3 text-xs space-x-1">
                      {pg.showInNavbar && (
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold">Navbar</span>
                      )}
                      {pg.showInFooter && (
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold">Footer</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          pg.isPublished ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {pg.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(pg)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit Page"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(pg._id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          title="Delete Page"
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
              total={filteredPages.length}
              onPageChange={setPageNum}
              itemLabel="pages"
            />
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b">
              <h3 className="text-xl font-bold">{editing ? "Edit Page" : "Create New Page"}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Page Title *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                    placeholder="e.g. Refund Policy or PDF Bundle Guide"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">URL Slug (optional)</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto-generated-from-title"
                    className="w-full border rounded-lg px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Subtitle</label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Banner Image (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.bannerImageUrl}
                    onChange={(e) => setForm({ ...form, bannerImageUrl: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 border rounded-lg px-3 py-2 text-sm"
                  />
                  <label className="px-3 py-2 bg-gray-900 text-white rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? "Uploading..." : "Upload"}
                    <input type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Page Content *</label>
                <textarea
                  rows={7}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  required
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">CTA Button Text (Optional)</label>
                  <input
                    type="text"
                    value={form.ctaText}
                    onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                    placeholder="e.g. Browse PDFs"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">CTA Button Link (Optional)</label>
                  <input
                    type="text"
                    value={form.ctaLink}
                    onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                    placeholder="/explore"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 p-3 bg-gray-50 rounded-lg text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showInNavbar}
                    onChange={(e) => setForm({ ...form, showInNavbar: e.target.checked })}
                  />
                  Show in Navbar
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showInFooter}
                    onChange={(e) => setForm({ ...form, showInFooter: e.target.checked })}
                  />
                  Show in Footer
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Published (Visible Live)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700"
                >
                  {editing ? "Update Page" : "Create Page"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
