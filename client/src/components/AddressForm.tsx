"use client";

import { useState } from "react";

interface Props {
  initialData?: any;
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

export default function AddressForm({
  initialData,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState(
    initialData || {
      name: "",
      mobile: "",
      alternate_mobile: "",
      pincode: "",
      address: "",
      city: "",
      state: "",
      landmark: "",
    }
  );

  const handleChange = (e: any) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border p-4 rounded-xl shadow-md flex flex-col gap-3"
    >
      {[
        "name",
        "mobile",
        "alternate_mobile",
        "pincode",
        "address",
        "city",
        "state",
        "landmark",
      ].map((field) => (
        <input
          key={field}
          name={field}
          value={form[field] || ""}
          onChange={handleChange}
          placeholder={field.replace("_", " ").toUpperCase()}
          className="p-2 border rounded"
        />
      ))}

      <div className="flex justify-end gap-3 mt-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 bg-gray-300 rounded hover:bg-gray-400"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Save
        </button>
      </div>
    </form>
  );
}
