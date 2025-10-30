"use client";

import { useState, useEffect } from "react";
import adminAPI from "@/utils/admin";
import ProductForm from "../../components/ProductForm";

const categories = [
  "Electronics",
  "TVs & Appliances",
  "Men",
  "Women",
  "Baby & Kids",
  "Home & Furniture",
  "Sports, Books & More",
];

export default function AdminDashboard() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);

  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch products from backend
  const fetchProducts = async (p: number = 1) => {
    try {
      setLoading(true);
      const res = await adminAPI.get("/", {
        params: {
          page: p,
          limit,
          category: selectedCategory || undefined,
          q: searchQuery || undefined,
        },
      });
      if (res.data.status) setProducts(res.data.products);
    } catch (err) {
      console.error("Error fetching products:", err);
      alert("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts(page);
  }, [page, selectedCategory, searchQuery]);

  // ... keep imports and component top as-is ...

  // Create or Update product
  const handleSaveProduct = async (data: any) => {
    try {
      const formData = new FormData();

      // Basic scalar fields
      formData.append("name", data.name);
      formData.append("category", data.category);
      formData.append("sub_category", data.sub_category);
      formData.append("brand", data.brand);
      formData.append("stock", String(data.stock ?? 0));
      formData.append("isFeatured", String(!!data.isFeatured));
      formData.append("status", data.status || "active");

      // Price (ensure full object)
      const priceObj = {
        mrp: Number(data.price?.mrp ?? data.price?.sale ?? data.price ?? 0),
        sale: Number(data.price?.sale ?? data.price ?? 0),
        discount_percent: Number(data.price?.discount_percent ?? 0),
      };
      formData.append("price", JSON.stringify(priceObj));

      // Description: explicit object
      const descObj = data.description ?? { short: "", long: "" };
      formData.append("description", JSON.stringify(descObj));

      // Specifications: ensure at least empty object
      formData.append(
        "specifications",
        JSON.stringify(data.specifications ?? {})
      );

      // Tags as a JSON string (safer across servers/parsers)
      if (data.tags && Array.isArray(data.tags)) {
        formData.append("tags", JSON.stringify(data.tags));
      } else {
        formData.append("tags", JSON.stringify([]));
      }

      // Append image files (use 'images' key)
      if (data.images && Array.isArray(data.images)) {
        data.images.forEach((file: File, i: number) => {
          // key name 'images' — common & clear
          formData.append("images", file);
        });
      }

      let res;
      if (editProduct) {
        // Update existing product
        // NOTE: do NOT set Content-Type header manually; axios will set it with correct boundary
        res = await adminAPI.put(`/${editProduct._id}`, formData);
      } else {
        // Create new product
        res = await adminAPI.post("/", formData);
      }

      if (res?.data?.status) {
        alert(res.data.message || "Operation successful");
        setShowForm(false);
        setEditProduct(null);
        fetchProducts(page);
      } else {
        alert(res?.data?.message || "Operation failed");
      }
    } catch (err: any) {
      console.error("Error saving product:", err);
      // Prefer showing server message if present
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to save product";
      alert(msg);
    }
  };

  // Delete product
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      const res = await adminAPI.delete(`/${id}`);
      if (res.data.status) {
        alert(res.data.message);
        fetchProducts(page);
      }
    } catch (err: any) {
      console.error("Error deleting product:", err);
      alert(err.response?.data?.message || "Failed to delete product");
    }
  };

  // Update stock only
  const handleUpdateStock = async (id: string, stock: number) => {
    try {
      const res = await adminAPI.patch(`/${id}/inventory`, { stock });
      if (res.data.status) {
        alert(res.data.message);
        fetchProducts(page);
      }
    } catch (err: any) {
      console.error("Error updating stock:", err);
      alert(err.response?.data?.message || "Failed to update stock");
    }
  };

  return (
    <div className="max-w-7xl mx-auto mt-10 p-6 bg-gray-50 rounded-xl shadow-sm">
      <h1 className="text-3xl font-bold mb-6 text-center">Admin Dashboard</h1>

      {/* Category Filters and Search */}
      <div className="flex flex-col md:flex-row justify-between mb-4 gap-2">
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`px-3 py-1 rounded transition-colors ${
                selectedCategory === cat
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
              onClick={() =>
                setSelectedCategory(selectedCategory === cat ? "" : cat)
              }
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Search products..."
          className="border px-3 py-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Add Product Button */}
      <div className="flex justify-end mb-4">
        <button
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          onClick={() => {
            setEditProduct(null);
            setShowForm(true);
          }}
        >
          + Add Product
        </button>
      </div>

      {/* Loading State */}
      {loading ? (
        <p className="text-center py-8">Loading products...</p>
      ) : products.length === 0 ? (
        <p className="text-center py-8 text-gray-500">No products found</p>
      ) : (
        <>
          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <div
                key={product._id}
                className="border rounded-lg p-4 flex flex-col gap-2 shadow hover:shadow-md transition-shadow bg-white"
              >
                {/* Product Images */}
                <div className="flex gap-1 overflow-x-auto">
                  {product.images && product.images.length > 0 ? (
                    product.images.map((img: any, i: number) => (
                      <img
                        key={i}
                        src={img.url || "/placeholder.png"}
                        alt={img.alt || product.name}
                        className="h-20 w-20 object-cover rounded border"
                      />
                    ))
                  ) : (
                    <div className="h-20 w-20 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">
                      No Image
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <h3
                  className="font-semibold text-lg truncate"
                  title={product.name}
                >
                  {product.name}
                </h3>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Category:</span>{" "}
                  {product.category}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Sub-category:</span>{" "}
                  {product.sub_category}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Brand:</span> {product.brand}
                </p>
                <div className="flex gap-2 items-center">
                  <p className="text-lg font-bold text-green-600">
                    ₹{product.price?.sale}
                  </p>
                  {product.price?.mrp > product.price?.sale && (
                    <p className="text-sm text-gray-500 line-through">
                      ₹{product.price?.mrp}
                    </p>
                  )}
                  {product.price?.discount_percent > 0 && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                      {product.price.discount_percent}% OFF
                    </span>
                  )}
                </div>
                <p className="text-sm">
                  <span className="font-medium">Stock:</span>{" "}
                  <span
                    className={
                      product.stock > 0 ? "text-green-600" : "text-red-600"
                    }
                  >
                    {product.stock}
                  </span>
                </p>
                <p className="text-xs text-gray-500">
                  Status: <span className="capitalize">{product.status}</span>
                </p>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-2 flex-wrap">
                  <button
                    onClick={() => {
                      setEditProduct(product);
                      setShowForm(true);
                    }}
                    className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(product._id)}
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors text-sm"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => {
                      const stock = prompt(
                        "Enter new stock quantity:",
                        product.stock.toString()
                      );
                      if (stock !== null && !isNaN(Number(stock))) {
                        handleUpdateStock(product._id, Number(stock));
                      }
                    }}
                    className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition-colors text-sm"
                  >
                    Update Stock
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          <div className="flex justify-center items-center mt-6 gap-2">
            <button
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <span className="px-4 py-2 font-medium">Page {page}</span>
            <button
              onClick={() => setPage((prev) => prev + 1)}
              disabled={products.length < limit}
              className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </>
      )}

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full my-8">
            <h2 className="text-2xl font-bold mb-4">
              {editProduct ? "Edit Product" : "Add New Product"}
            </h2>
            <ProductForm
              initialData={editProduct}
              onSubmit={handleSaveProduct}
              onCancel={() => {
                setShowForm(false);
                setEditProduct(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
