"use client";

export default function AddressCard({ address, onEdit, onDelete }: any) {
  return (
    <div className="p-4 border rounded-lg bg-white shadow-sm flex flex-col gap-2">
      <h3 className="text-lg font-semibold">{address.name}</h3>
      <p>{address.address}</p>
      <p>
        {address.city}, {address.state} - {address.pincode}
      </p>
      <p>
        📞 {address.mobile}
        {address.alternate_mobile && ` / ${address.alternate_mobile}`}
      </p>
      {address.landmark && <p>🏠 Landmark: {address.landmark}</p>}

      <div className="flex justify-end gap-2 mt-2">
        <button
          onClick={() => onEdit(address)}
          className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(address._id)}
          className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
