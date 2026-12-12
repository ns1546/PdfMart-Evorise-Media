import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { SearchSortBar } from "../components/TableControls";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";

export default function Wishlist() {
  const { wishlist, loading, fetchWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name:asc");

  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlist();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const filteredWishlist = useMemo(() => {
    let list = [...(wishlist || [])];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.name || "").toLowerCase().includes(q) ||
          (p.brand || "").toLowerCase().includes(q)
      );
    }
    const [sb, so] = sortBy.split(":");
    list.sort((a, b) => {
      const mul = so === "asc" ? 1 : -1;
      if (sb === "price") return ((a.price || 0) - (b.price || 0)) * mul;
      return (a.name || "").localeCompare(b.name || "") * mul;
    });
    return list;
  }, [wishlist, search, sortBy]);

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg mb-4">Please login to view your wishlist</p>
          <Link to="/login" className="text-red-500 hover:underline">
            Login
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <h1 className="text-2xl font-bold mb-6">My Wishlist ({filteredWishlist.length})</h1>

      {wishlist.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border">
          <p className="text-gray-500 text-lg mb-4">Your wishlist is empty</p>
          <Link to="/explore" className="text-red-500 hover:underline">
            Browse PDFs &amp; Products
          </Link>
        </div>
      ) : (
        <>
          <SearchSortBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search saved wishlist items..."
            sortValue={sortBy}
            onSortChange={setSortBy}
            sortOptions={[
              { value: "name:asc", label: "Name A-Z" },
              { value: "price:asc", label: "Price: Low to High" },
              { value: "price:desc", label: "Price: High to Low" },
            ]}
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {filteredWishlist.map((product) => (
              <Link key={product._id} to={`/product/${product._id}`}>
                <ProductCard product={product} variant="wishlist" />
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
