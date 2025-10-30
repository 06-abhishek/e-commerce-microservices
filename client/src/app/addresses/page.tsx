"use client";

import { useEffect, useState } from "react";
import axios from "@/utils/axios";
import AddressCard from "@/components/AddressCard";
import AddressForm from "@/components/AddressForm";

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editData, setEditData] = useState<any>(null);

  const fetchAddresses = async () => {
    try {
      const res = await axios.get("/");
      if (res.data.status) {
        setAddresses(res.data.addresses || []);
      } else {
        setAddresses([]);
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        setAddresses([]);
      } else {
        console.error(err);
        alert("Failed to fetch addresses.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleAddAddress = async (data: any) => {
    try {
      const res = await axios.post("/", data);
      if (res.data.status) {
        alert("Address added successfully!");
        fetchAddresses();
        setShowForm(false);
      } else alert(res.data.message);
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to add address");
    }
  };

  const handleUpdateAddress = async (data: any) => {
    try {
      const res = await axios.put(`/?addressId=${editData._id}`, data);
      if (res.data.status) {
        alert("Address updated successfully!");
        fetchAddresses();
        setEditData(null);
      } else alert(res.data.message);
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to update address");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this address?")) return;
    try {
      const res = await axios.delete(`/?addressId=${id}`);
      if (res.data.status) {
        alert("Address deleted successfully!");
        fetchAddresses();
      } else alert(res.data.message);
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to delete address");
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-gray-50 rounded-xl shadow-sm">
      <h2 className="text-2xl font-bold mb-6 text-center">Your Addresses</h2>

      {loading ? (
        <p className="text-center">Loading addresses...</p>
      ) : (
        <div className="flex flex-col gap-4">
          {addresses.map((address) => (
            <AddressCard
              key={address._id}
              address={address}
              onEdit={(data: any) => setEditData(data)}
              onDelete={handleDelete}
            />
          ))}

          {(!addresses || addresses.length === 0) && (
            <p className="text-center text-gray-500">No addresses found.</p>
          )}
        </div>
      )}

      <div className="flex justify-center mt-6">
        {!showForm && !editData && (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
          >
            + Add New Address
          </button>
        )}
      </div>

      {(showForm || editData) && (
        <div className="mt-6">
          <AddressForm
            initialData={editData}
            onSubmit={editData ? handleUpdateAddress : handleAddAddress}
            onCancel={() => {
              setShowForm(false);
              setEditData(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
