"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, ShoppingCart, ShoppingBasket } from "lucide-react";
import { useUser } from "@/context/UserContext";

interface Product {
  _id: string;
  name: string;
  brand: string;
  price: { mrp: number; sale: number; discount_percent: number };
  images: { url: string; alt: string }[];
}

export default function Navbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const { user, setUser } = useUser();
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_AUTH_SERVICE}/session`,
          { withCredentials: true }
        );
        if (res.data.status && res.data.user) setUser(res.data.user);
        else setUser(null);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchSession();
  }, []);

  // Fetch search results
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timeoutId = setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);
      try {
        const res = await axios.get(
          `${process.env.NEXT_PUBLIC_PRODUCT_SERVICE}/search`,
          { params: { q: searchQuery, limit: 10 } }
        );
        if (res.data.status) setSearchResults(res.data.products);
        else setSearchError("No products found");
      } catch (err: any) {
        setSearchError("Failed to fetch search results");
      } finally {
        setSearchLoading(false);
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleLogout = async () => {
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_AUTH_SERVICE}/logout`,
        {},
        { withCredentials: true }
      );
      setUser(null);
      router.push("/");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <nav className="bg-white shadow px-4 py-3 sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link href="/">
          <h1 className="text-2xl font-bold text-blue-600 cursor-pointer">
            ShoppyGlobe
          </h1>
        </Link>

        {/* Search Input */}
        <div className="relative w-1/2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, brands..."
            className="w-full border rounded-lg px-4 py-2 shadow focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {searchQuery && (
            <div className="absolute top-full left-0 w-full bg-white border rounded-lg shadow max-h-80 overflow-y-auto mt-1 z-50">
              {searchLoading && (
                <p className="p-2 text-gray-500">Searching...</p>
              )}
              {searchError && <p className="p-2 text-red-500">{searchError}</p>}
              {searchResults.map((product) => (
                <Link key={product._id} href={`/product/${product._id}`}>
                  <div className="flex items-center gap-3 p-2 hover:bg-gray-100 cursor-pointer">
                    <Image
                      src={product.images[0]?.url || "/placeholder.png"}
                      alt={product.images[0]?.alt || product.name}
                      width={50}
                      height={50}
                      className="object-cover rounded"
                    />
                    <div>
                      <p className="font-semibold text-sm">{product.name}</p>
                      <p className="text-gray-500 text-xs">{product.brand}</p>
                    </div>
                    <p className="ml-auto font-bold text-sm">
                      ₹{product.price.sale.toLocaleString()}
                    </p>
                  </div>
                </Link>
              ))}
              {searchResults.length === 0 && !searchLoading && !searchError && (
                <p className="p-2 text-gray-500">No results found</p>
              )}
            </div>
          )}
        </div>

        {/* User icon / login */}
        <div className="relative" ref={dropdownRef}>
          {loading ? (
            <span>Loading...</span>
          ) : user ? (
            <div className="flex gap-4">
              <Link
                href="/cart"
                className="p-1 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <ShoppingBasket size={30} />
              </Link>

              <Link
                href="/orders"
                className="p-1 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <ShoppingCart size={30} />
              </Link>

              <button
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="p-1 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <User size={30} />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border rounded shadow-lg z-50 flex flex-col">
                  <Link
                    href="/addresses"
                    className="px-4 py-2 hover:bg-gray-100"
                  >
                    Addresses
                  </Link>

                  {user.isAdmin && (
                    <Link
                      href="/admin/products"
                      className="px-4 py-2 hover:bg-gray-100"
                    >
                      Admin Panel
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="text-left px-4 py-2 hover:bg-gray-100"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/auth/login">
              <span>Login</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
