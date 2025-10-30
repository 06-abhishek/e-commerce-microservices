"use client";
import { useEffect, useState } from "react";

export default function ProductForm({
  initialData,
  onSubmit,
  onCancel,
}: {
  initialData?: any;
  onSubmit: (data: any) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initialData?.name || "",
    category: initialData?.category || "",
    sub_category: initialData?.sub_category || "",
    brand: initialData?.brand || "",
    price: {
      mrp: initialData?.price?.mrp || 0,
      sale: initialData?.price?.sale || 0,
      discount_percent:
        initialData?.price?.discount_percent ||
        Math.round(
          initialData?.price?.mrp
            ? ((initialData.price.mrp - initialData.price.sale) /
                initialData.price.mrp) *
                100
            : 0
        ),
    },
    stock: initialData?.stock || 0,
    description: {
      short: initialData?.description?.short || "",
      long: initialData?.description?.long || "",
    },
    tags: initialData?.tags || [],
    isFeatured: initialData?.isFeatured || false,
    status: initialData?.status || "active",
    specifications: initialData?.specifications || {},
  });

  const [images, setImages] = useState<File[]>([]);

  // Auto calculate discount %
  const updateDiscount = (mrp: number, sale: number) => {
    if (mrp > 0 && sale > 0) {
      const discount = Math.round(((mrp - sale) / mrp) * 100);
      setForm((prev) => ({
        ...prev,
        price: { ...prev.price, mrp, sale, discount_percent: discount },
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        price: { ...prev.price, mrp, sale, discount_percent: 0 },
      }));
    }
  };

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    if (name === "mrp" || name === "sale") {
      updateDiscount(
        name === "mrp" ? Number(value) : Number(form.price.mrp),
        name === "sale" ? Number(value) : Number(form.price.sale)
      );
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleDescriptionChange = (e: any) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      description: { ...prev.description, [name]: value },
    }));
  };

  const handleTagChange = (e: any) => {
    setForm((prev) => ({ ...prev, tags: e.target.value.split(",") }));
  };

  const handleImageChange = (e: any) => {
    const files: any = Array.from(e.target.files);
    setImages(files);
  };

  // 🧩 Dynamic Specifications UI
  const [specHeader, setSpecHeader] = useState("");
  const [subKey, setSubKey] = useState("");
  const [subValue, setSubValue] = useState("");

  const addSpecification = () => {
    if (!specHeader || !subKey || !subValue) return alert("Fill all fields");
    setForm((prev) => {
      const existing = { ...(prev.specifications || {}) };
      const header = existing[specHeader] || {};
      header[subKey] = subValue;
      existing[specHeader] = header;
      return { ...prev, specifications: existing };
    });
    setSubKey("");
    setSubValue("");
  };

  const removeHeader = (header: string) => {
    setForm((prev) => {
      const updated = { ...prev.specifications };
      delete updated[header];
      return { ...prev, specifications: updated };
    });
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    onSubmit({ ...form, images });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {/* BASIC DETAILS */}
      <input
        type="text"
        name="name"
        value={form.name}
        onChange={handleChange}
        placeholder="Product Name"
        className="border px-2 py-1 rounded"
        required
      />

      <select
        name="category"
        value={form.category}
        onChange={handleChange}
        className="border px-2 py-1 rounded"
        required
      >
        <option value="">Select Category</option>
        {[
          "Electronics",
          "TVs & Appliances",
          "Men",
          "Women",
          "Baby & Kids",
          "Home & Furniture",
          "Sports, Books & More",
        ].map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <input
        type="text"
        name="sub_category"
        value={form.sub_category}
        onChange={handleChange}
        placeholder="Sub-category"
        className="border px-2 py-1 rounded"
        required
      />

      <input
        type="text"
        name="brand"
        value={form.brand}
        onChange={handleChange}
        placeholder="Brand"
        className="border px-2 py-1 rounded"
        required
      />

      {/* PRICE SECTION */}
      <div className="grid grid-cols-3 gap-2">
        <input
          type="number"
          name="mrp"
          value={form.price.mrp}
          onChange={handleChange}
          placeholder="Actual Price (MRP)"
          className="border px-2 py-1 rounded"
          required
        />
        <input
          type="number"
          name="sale"
          value={form.price.sale}
          onChange={handleChange}
          placeholder="Offer Price"
          className="border px-2 py-1 rounded"
          required
        />
        <input
          type="text"
          value={`${form.price.discount_percent}% OFF`}
          readOnly
          className="border px-2 py-1 rounded bg-gray-100"
        />
      </div>

      {/* STOCK */}
      <input
        type="number"
        name="stock"
        value={form.stock}
        onChange={handleChange}
        placeholder="Stock"
        className="border px-2 py-1 rounded"
        required
      />

      {/* DESCRIPTION */}
      <textarea
        name="short"
        value={form.description.short}
        onChange={handleDescriptionChange}
        placeholder="Short Description"
        className="border px-2 py-1 rounded"
        required
      />

      <textarea
        name="long"
        value={form.description.long}
        onChange={handleDescriptionChange}
        placeholder="Long Description"
        className="border px-2 py-1 rounded"
        rows={4}
      />

      {/* TAGS */}
      <input
        type="text"
        name="tags"
        value={form.tags.join(",")}
        onChange={handleTagChange}
        placeholder="Tags (comma separated)"
        className="border px-2 py-1 rounded"
      />

      {/* IMAGES */}
      <input
        type="file"
        multiple
        onChange={handleImageChange}
        className="border px-2 py-1 rounded"
      />

      {/* FEATURED + STATUS */}
      <div className="flex gap-2 items-center">
        <label>Featured</label>
        <input
          type="checkbox"
          name="isFeatured"
          checked={form.isFeatured}
          onChange={handleChange}
        />
      </div>

      <select
        name="status"
        value={form.status}
        onChange={handleChange}
        className="border px-2 py-1 rounded"
      >
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
        <option value="out_of_stock">Out of Stock</option>
      </select>

      {/* SPECIFICATIONS */}
      <div className="border rounded p-3 bg-gray-50">
        <h3 className="font-semibold mb-2">Specifications</h3>
        <div className="flex flex-col gap-2 mb-3">
          <input
            type="text"
            value={specHeader}
            onChange={(e) => setSpecHeader(e.target.value)}
            placeholder="Header (e.g. General, Warranty)"
            className="border px-2 py-1 rounded"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={subKey}
              onChange={(e) => setSubKey(e.target.value)}
              placeholder="Sub-point (e.g. Model Name)"
              className="border px-2 py-1 rounded flex-1"
            />
            <input
              type="text"
              value={subValue}
              onChange={(e) => setSubValue(e.target.value)}
              placeholder="Description (e.g. Edge 60 Pro)"
              className="border px-2 py-1 rounded flex-1"
            />
            <button
              type="button"
              onClick={addSpecification}
              className="px-3 py-1 bg-blue-600 text-white rounded"
            >
              Add
            </button>
          </div>
        </div>

        {/* Display Current Specs */}
        {form.specifications &&
          Object.keys(form.specifications).map((header) => (
            <div
              key={header}
              className="border-t border-gray-300 mt-2 pt-2 text-sm"
            >
              <div className="flex justify-between items-center">
                <strong>{header}</strong>
                <button
                  type="button"
                  onClick={() => removeHeader(header)}
                  className="text-red-500 text-xs"
                >
                  Remove
                </button>
              </div>
              <ul className="ml-4 list-disc">
                {Object.entries(form.specifications[header]).map(
                  ([k, v]: any) => (
                    <li key={k}>
                      <strong>{k}:</strong> {v}
                    </li>
                  )
                )}
              </ul>
            </div>
          ))}
      </div>

      {/* ACTION BUTTONS */}
      <div className="flex gap-2">
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          {initialData ? "Update" : "Add"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-gray-400 text-white rounded"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
