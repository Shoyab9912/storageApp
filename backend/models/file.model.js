import { Schema, model } from "mongoose";

const fileSchema = new Schema(
  {
    extension: {
      type: String,
      required: [true, "extension required"],
    },
    name: {
      type: String,
      required: [true, "name field required"],
    },
    size: {
      type: Number,
      required: [true, "size field required"],
    },
    parentDirId: {
      type: Schema.Types.ObjectId,
      ref: "Directory",
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    isUploading: {
      type: Boolean,
      required: true,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);


fileSchema.index({ parentDirId: 1, userId: 1 });
fileSchema.index(
  { deletedAt: 1, userId: 1 },
  { partialFilterExpression: { isDeleted: true } },
);


const File = model("File", fileSchema);

export default File;
