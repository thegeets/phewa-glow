import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, ArrowRight } from "lucide-react";
import { useProducts } from "../context/ProductContext";

export default function SearchModal({ isOpen, onClose }) {
  const { products } = useProducts();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Reset state on close
  const handleClose = () => {
    setQuery("");
    setDebouncedQuery("");
    setSelectedCategory("All");
    onClose();
  };

  // Autofocus input when modal opens, reset when closes
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setQuery("");
      setDebouncedQuery("");
      setSelectedCategory("All");
    }
  }, [isOpen]);

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Debounce query by 200ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const categories = ["All", "Skincare", "Makeup", "Haircare", "Bodycare"];

  // Searchable text extractor
  const getProductSearchableText = (product) => {
    const parts = [
      product.name,
      product.category,
      product.subcategory,
      product.badge,
      product.tag,
      Array.isArray(product.tags) ? product.tags.join(" ") : product.tags,
      product.description,
      Array.isArray(product.ingredients)
        ? product.ingredients.join(" ")
        : product.ingredients,
      Array.isArray(product.keyIngredients)
        ? product.keyIngredients.join(" ")
        : product.keyIngredients,
    ];
    return parts.filter(Boolean).join(" ").toLowerCase();
  };

  // Default popular / best seller products (up to 6)
  const defaultPopularProducts = useMemo(() => {
    const categoryFiltered =
      selectedCategory === "All"
        ? products
        : products.filter(
            (p) =>
              p.category &&
              p.category.toLowerCase() === selectedCategory.toLowerCase()
          );

    const badgePriority = {
      "Best Seller": 4,
      Popular: 3,
      Trending: 2,
      Premium: 1,
      New: 1,
    };

    const sorted = [...categoryFiltered].sort((a, b) => {
      const priorityA = badgePriority[a.badge] || 0;
      const priorityB = badgePriority[b.badge] || 0;
      if (priorityB !== priorityA) {
        return priorityB - priorityA;
      }
      return (Number(b.rating) || 0) - (Number(a.rating) || 0);
    });

    return sorted.slice(0, 6);
  }, [products, selectedCategory]);

  const isQueryEmpty = !debouncedQuery.trim();

  // Filter products by category AND query (multi-word, case-insensitive)
  const filteredResults = useMemo(() => {
    if (isQueryEmpty) {
      return defaultPopularProducts;
    }

    const queryWords = debouncedQuery
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    return products.filter((p) => {
      const matchesCat =
        selectedCategory === "All" ||
        (p.category &&
          p.category.toLowerCase() === selectedCategory.toLowerCase());
      if (!matchesCat) return false;

      const searchableText = getProductSearchableText(p);
      return queryWords.every((word) => searchableText.includes(word));
    });
  }, [products, selectedCategory, debouncedQuery, isQueryEmpty, defaultPopularProducts]);

  // Navigate to Shop page with search & category params
  const handleNavigateToShop = () => {
    const trimmed = query.trim();
    const params = new URLSearchParams();
    if (trimmed) {
      params.set("search", trimmed);
    }
    if (selectedCategory && selectedCategory !== "All") {
      params.set("category", selectedCategory);
    }
    const queryString = params.toString();
    handleClose();
    navigate(queryString ? `/shop?${queryString}` : "/shop");
  };

  const handleProductSelect = (id) => {
    handleClose();
    navigate(`/product/${id}`);
  };

  if (!isOpen) return null;

  const trimmedDebounced = debouncedQuery.trim();
  let footerCountText = "";
  if (isQueryEmpty) {
    footerCountText = "Popular products";
  } else {
    const count = filteredResults.length;
    footerCountText = `${count} ${count === 1 ? "result" : "results"} for '${trimmedDebounced}'`;
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.7)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        zIndex: 99999,
        padding: "60px 20px 20px",
      }}
      onClick={handleClose}
    >
      <div
        style={{
          background: "#ffffff",
          width: "100%",
          maxWidth: "650px",
          borderRadius: "24px",
          overflow: "hidden",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
          animation: "modalFadeUp 0.25s ease-out",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <Search size={22} color="#bd6975" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search beauty products, serums, glow primers..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleNavigateToShop();
              }
            }}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              fontSize: "16px",
              fontWeight: "500",
              color: "#1e293b",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setDebouncedQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                padding: "4px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={18} />
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            style={{
              background: "#f1f5f9",
              border: "none",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Category Pill Filters */}
        <div
          style={{
            padding: "12px 24px",
            background: "#f8fafc",
            display: "flex",
            gap: "8px",
            borderBottom: "1px solid #e2e8f0",
            overflowX: "auto",
          }}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: "6px 14px",
                borderRadius: "20px",
                border:
                  selectedCategory === cat
                    ? "1px solid #bd6975"
                    : "1px solid #cbd5e1",
                background: selectedCategory === cat ? "#bd6975" : "#ffffff",
                color: selectedCategory === cat ? "#ffffff" : "#475569",
                fontSize: "12px",
                fontWeight: "600",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div
          style={{
            maxHeight: "380px",
            overflowY: "auto",
            padding: "12px 16px",
          }}
        >
          {filteredResults.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 20px",
                color: "#64748b",
              }}
            >
              <p
                style={{
                  margin: "0 0 6px",
                  fontSize: "15px",
                  fontWeight: "600",
                  color: "#1e293b",
                }}
              >
                {trimmedDebounced
                  ? `No products found for "${trimmedDebounced}"`
                  : "No matching products found"}
              </p>
              <p style={{ margin: 0, fontSize: "13px" }}>
                {trimmedDebounced
                  ? "Try checking your spelling, using different keywords, or selecting another category."
                  : "Try selecting 'All' or a different category."}
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              {filteredResults.map((p) => {
                const imgPath = p.image
                  ? "/" +
                    p.image.replace(/^public\//, "").replace(/^\//, "")
                  : "/Hydrating Glow Serum.png";
                return (
                  <div
                    key={p.id}
                    onClick={() => handleProductSelect(p.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      padding: "10px 14px",
                      borderRadius: "14px",
                      cursor: "pointer",
                      transition: "all 0.15s",
                      border: "1px solid transparent",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#fdf2f4";
                      e.currentTarget.style.borderColor = "#fecdd3";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.borderColor = "transparent";
                    }}
                  >
                    <img
                      src={imgPath}
                      alt={p.name}
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "10px",
                        objectFit: "cover",
                        background: "#f8fafc",
                      }}
                      onError={(e) => {
                        e.target.src = "/Hydrating Glow Serum.png";
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "700",
                            color: "#bd6975",
                            textTransform: "uppercase",
                          }}
                        >
                          {p.category}
                        </span>
                        {p.badge && (
                          <span
                            style={{
                              fontSize: "10px",
                              padding: "1px 6px",
                              borderRadius: "6px",
                              background: "#fffbeb",
                              color: "#b45309",
                              fontWeight: "600",
                            }}
                          >
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <span
                        style={{
                          display: "block",
                          fontSize: "14px",
                          fontWeight: "600",
                          color: "#1e293b",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.name}
                      </span>
                    </div>
                    <strong
                      style={{
                        fontSize: "14px",
                        color: "#bd6975",
                        whiteSpace: "nowrap",
                      }}
                    >
                      Rs. {Number(p.price).toLocaleString()}
                    </strong>
                    <ArrowRight size={16} color="#94a3b8" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "12px 24px",
            background: "#f8fafc",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "12px",
            color: "#64748b",
          }}
        >
          <span>{footerCountText}</span>
          <button
            type="button"
            onClick={handleNavigateToShop}
            style={{
              background: "none",
              border: "none",
              color: "#bd6975",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            View all in Shop →
          </button>
        </div>
      </div>
    </div>
  );
}
