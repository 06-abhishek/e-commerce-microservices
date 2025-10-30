"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useUser } from "@/context/UserContext";
import Reviews from "@/components/Reviews";

interface Product {
  _id: string;
  name: string;
  brand: string;
  category: string;
  sub_category: string;
  price: { mrp: number; sale: number; discount_percent: number };
  stock: number;
  description: { short: string; long: string };
  specifications: Record<string, Record<string, string>>;
  images: { url: string; alt: string }[];
  tags?: string[];
  isFeatured?: boolean;
  status: string;
}

export default function ProductPage() {
  const { user } = useUser();
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState<number>(1);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<number>(0);

  // Fetch product details
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_PRODUCT_SERVICE}/${id}`
        );

        console.log(res.data);

        if (res.data.status) setProduct(res.data.product);
        else setError("Product not found");
      } catch (err) {
        console.error("Error fetching product:", err);
        setError("Failed to fetch product");
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  // Add item to cart
  const handleAddToCart = async () => {
    if (!product) return;
    setIsAdding(true);
    try {
      if (!user || !user.verified) {
        toast.error("Please login to add items to cart");
        setIsAdding(false);
        return;
      }

      const payload = { productId: product._id, qty };
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_CART_SERVICE}/`,
        payload,
        { withCredentials: true }
      );

      if (res.data.status)
        toast.success(res.data.message || "Added to cart successfully!");
      else toast.error(res.data.message || "Failed to add item");
    } catch (err: any) {
      console.error("Error adding to cart:", err);
      toast.error(
        err.response?.data?.message ||
          "Something went wrong while adding to cart"
      );
    } finally {
      setIsAdding(false);
    }
  };

  if (loading) return <div className="text-center mt-20">Loading...</div>;
  if (error)
    return <div className="text-center mt-20 text-red-500">{error}</div>;
  if (!product)
    return <div className="text-center mt-20">No product found</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* PRODUCT HEADER */}
      <div className="flex flex-col md:flex-row gap-8">
        {/* Images Section */}
        <div className="flex-1">
          {product.images?.length > 0 ? (
            <div className="space-y-3">
              <div className="border rounded-lg overflow-hidden">
                <Image
                  src={product.images[selectedImage]?.url || "/placeholder.png"}
                  alt={product.images[selectedImage]?.alt || product.name}
                  width={500}
                  height={500}
                  className="object-contain w-full h-[400px]"
                />
              </div>

              {/* Thumbnail carousel */}
              <div className="flex gap-2 overflow-x-auto">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`border-2 rounded-lg overflow-hidden ${
                      selectedImage === index
                        ? "border-blue-600"
                        : "border-transparent"
                    }`}
                  >
                    <Image
                      src={img.url || "/placeholder.png"}
                      alt={img.alt || product.name}
                      width={80}
                      height={80}
                      className="object-cover w-20 h-20"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Image
              src="/placeholder.png"
              alt={product.name}
              width={400}
              height={400}
              className="object-contain rounded-lg"
            />
          )}
        </div>

        {/* Details Section */}
        <div className="flex-1 space-y-4">
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <p className="text-gray-600">{product.brand}</p>
          <p className="text-sm text-gray-500">
            {product.category} → {product.sub_category}
          </p>

          {/* Price Section */}
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-blue-700">
              ₹{product.price.sale.toLocaleString()}
            </p>
            <p className="text-gray-500 text-sm">
              MRP:{" "}
              <span className="line-through">
                ₹{product.price.mrp.toLocaleString()}
              </span>{" "}
              <span className="text-green-600 ml-2">
                {product.price.discount_percent}% OFF
              </span>
            </p>
          </div>

          <p className="text-gray-700">{product.description?.short}</p>

          {/* Stock Info */}
          <p
            className={`text-sm font-medium ${
              product.stock > 0 ? "text-green-600" : "text-red-500"
            }`}
          >
            {product.stock > 0
              ? `${product.stock} in stock`
              : "Currently out of stock"}
          </p>

          {/* Add to Cart */}
          {user && user.verified && product.stock > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <button
                  className="px-3 py-1 border rounded disabled:opacity-50"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty === 1}
                >
                  -
                </button>
                <span className="font-semibold">{qty}</span>
                <button
                  className="px-3 py-1 border rounded"
                  onClick={() => setQty((q) => q + 1)}
                >
                  +
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={isAdding || product.stock <= 0}
                className={`bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition ${
                  isAdding ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {isAdding
                  ? "Adding..."
                  : product.stock > 0
                  ? "Add to Cart"
                  : "Out of Stock"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* LONG DESCRIPTION */}
      {product.description?.long && (
        <div className="mt-10 border-t pt-6">
          <h2 className="text-xl font-semibold mb-3">Product Description</h2>
          <p className="text-gray-700 leading-relaxed">
            {product.description.long}
          </p>
        </div>
      )}

      {/* SPECIFICATIONS */}
      {product.specifications &&
        Object.keys(product.specifications).length > 0 && (
          <div className="mt-10 border-t pt-6">
            <h2 className="text-xl font-semibold mb-4">Specifications</h2>
            <div className="space-y-6">
              {Object.entries(product.specifications).map(([header, specs]) => (
                <div key={header}>
                  <h3 className="font-semibold text-gray-800 mb-2">{header}</h3>
                  <table className="w-full text-sm border rounded">
                    <tbody>
                      {Object.entries(specs).map(([key, value]) => (
                        <tr
                          key={key}
                          className="border-b last:border-b-0 hover:bg-gray-50"
                        >
                          <td className="py-2 px-3 font-medium w-1/3 border-r">
                            {key}
                          </td>
                          <td className="py-2 px-3">{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* TAGS */}
      {product.tags && product.tags.length > 0 && (
        <div className="mt-6 border-t pt-4">
          <h3 className="font-semibold text-gray-700 mb-2">Tags</h3>
          <div className="flex flex-wrap gap-2">
            {product.tags.map((tag, i) => (
              <span
                key={i}
                className="bg-gray-200 text-gray-700 text-xs px-2 py-1 rounded"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* REVIEWS SECTION */}
      <div className="mt-10 border-t pt-6">
        <h2 className="text-xl font-semibold mb-4">Customer Reviews</h2>

        <Reviews productId={product._id} user={user} />
      </div>
    </div>
  );
}
