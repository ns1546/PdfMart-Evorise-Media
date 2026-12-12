import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { pagesAPI } from "../services/api";
import { resolveImageUrl } from "../utils/imageUrl";
import { ArrowRight } from "lucide-react";

export default function CustomPageView() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    pagesAPI
      .getPageBySlug(slug)
      .then((res) => {
        if (res.data?.page) setPage(res.data.page);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600" />
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fafafa] px-4 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Page Not Found</h1>
        <p className="text-gray-500 mb-6">The requested page does not exist or has been unpublished.</p>
        <Link to="/" className="px-6 py-2.5 bg-red-600 text-white rounded-lg font-semibold">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-sm text-gray-500 mb-4">
          <Link to="/" className="hover:text-black">
            Home
          </Link>{" "}
          / <span className="text-black font-medium">{page.title}</span>
        </div>

        <article className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {page.bannerImageUrl && (
            <img
              src={resolveImageUrl(page.bannerImageUrl)}
              alt={page.title}
              className="w-full h-64 object-cover"
            />
          )}
          <div className="p-8 sm:p-10 space-y-5">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{page.title}</h1>
              {page.subtitle && (
                <p className="text-lg text-gray-600 mt-2">{page.subtitle}</p>
              )}
            </div>
            <div className="text-gray-700 leading-relaxed whitespace-pre-line text-base border-t pt-6">
              {page.content}
            </div>
            {page.ctaText && page.ctaLink && (
              <div className="pt-4">
                <Link
                  to={page.ctaLink}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition"
                >
                  {page.ctaText} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
