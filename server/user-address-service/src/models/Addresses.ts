import mongoose from "mongoose";

const AddressesSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      require: [true, "userId is required"],
    },

    name: { type: String, require: [true, "name is required"] },
    mobile: { type: String, require: [true, "mobile number is required"] },
    alternate_mobile: { type: String },

    pincode: { type: String, require: [true, "pincode is required"] },
    address: { type: String, require: [true, "name is required"] },

    city: { type: String, require: [true, "name is required"] },
    state: { type: String, require: [true, "name is required"] },
    landmark: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Addresses", AddressesSchema);
