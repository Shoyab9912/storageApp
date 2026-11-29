import { Schema, model } from "mongoose";
import { dir } from "node:console";

const directorySchema = new Schema({
  name: {
    type: String,
    required: [true, "name field required"],
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
  },
  size: {
    type: Number,
    default: 0,
  },
  binSize: {
    type: Number,
    default: 0,
  },
  parentDirId: {
    type: Schema.Types.ObjectId,
    ref: "Directory",
    default: null,
  },
  path: {
    type: [Schema.Types.ObjectId],
    default: [],
  },
},{
  timestamps:true,
});

directorySchema.index({ parentDirId: 1, userId: 1 });

const Directory = model("Directory", directorySchema);

export default Directory;
