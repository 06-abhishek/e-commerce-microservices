"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import axios from "axios";
import Link from "next/link";

interface Product {
  _id: string;
  name: string;
  brand: string;
  price: { mrp: number; sale: number; discount_percent: number };
  images: { url: string; alt: string }[];
  category: string;
  sub_category: string;
}

interface Recommendations {
  featured: Product[];
  trending: Product[];
  categories: Record<string, Product[]>;
}

export default function HomePage() {
  const [recommendations, setRecommendations] =
    useState<Recommendations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_PRODUCT_SERVICE}/recommendations`,
          {
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        console.log(res.data);

        if (res.data.status) {
          setRecommendations(res.data.data);
        } else {
          setError("Failed to fetch recommendations");
        }
      } catch (err: any) {
        console.error("Error fetching recommendations:", err);
        if (err.response) {
          // Backend returned a response with error code
          setError(
            `Backend error: ${err.response.status} - ${err.response.statusText}`
          );
        } else if (err.request) {
          // Request made but no response
          setError("No response from backend. Is it running?");
        } else {
          setError("Request error: " + err.message);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) return <div className="text-center mt-20">Loading...</div>;
  if (error)
    return <div className="text-center mt-20 text-red-500">{error}</div>;
  if (!recommendations)
    return <div className="text-center mt-20">No products found</div>;

  return (
    <div className="container mx-auto px-4 py-6 space-y-12">
      {/* Featured Carousel */}
      <section>
        <h2 className="text-2xl font-bold mb-4">Featured Products</h2>
        <div className="flex overflow-x-auto space-x-4">
          {recommendations.featured.map((product) => (
            <Link key={product._id} href={`/product/${product._id}`}>
              <div className="min-w-[200px] border rounded-lg p-2 shadow hover:shadow-lg transition cursor-pointer">
                <Image
                  src={product.images[0]?.url || "/placeholder.png"}
                  alt={product.images[0]?.alt || product.name}
                  width={200}
                  height={200}
                  className="object-cover rounded"
                />
                <h3 className="mt-2 font-semibold text-sm">{product.name}</h3>
                <p className="text-gray-500 text-xs">{product.brand}</p>
                <p className="mt-1 font-bold text-sm">
                  ₹{product.price.sale.toLocaleString()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Products */}
      <section>
        <h2 className="text-2xl font-bold mb-4">Trending</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {recommendations.trending.map((product) => (
            <Link key={product._id} href={`/product/${product._id}`}>
              <div className="border rounded-lg p-2 shadow hover:shadow-lg transition cursor-pointer">
                <Image
                  src={product.images[0]?.url || "/placeholder.png"}
                  alt={product.images[0]?.alt || product.name}
                  width={200}
                  height={200}
                  className="object-cover rounded"
                />
                <h3 className="mt-2 font-semibold text-sm">{product.name}</h3>
                <p className="text-gray-500 text-xs">{product.brand}</p>
                <p className="mt-1 font-bold text-sm">
                  ₹{product.price.sale.toLocaleString()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories */}
      {Object.entries(recommendations.categories).map(
        ([category, products]) => (
          <section key={category}>
            <h2 className="text-2xl font-bold mb-4">{category}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {products.map((product) => (
                <Link key={product._id} href={`/product/${product._id}`}>
                  <div className="border rounded-lg p-2 shadow hover:shadow-lg transition cursor-pointer">
                    <Image
                      src={product.images[0]?.url || "/placeholder.png"}
                      alt={product.images[0]?.alt || product.name}
                      width={200}
                      height={200}
                      className="object-cover rounded"
                    />
                    <h3 className="mt-2 font-semibold text-sm">
                      {product.name}
                    </h3>
                    <p className="text-gray-500 text-xs">{product.brand}</p>
                    <p className="mt-1 font-bold text-sm">
                      ₹{product.price.sale.toLocaleString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )
      )}
    </div>
  );
}
