import { Schema } from 'mongoose';

export function softDelete(schema: Schema) {
  schema.pre(['find', 'findOne', 'countDocuments', 'findOneAndUpdate', 'updateOne', 'updateMany'], function (this: any) {
    this.where({ deletedAt: null });
  });
}
