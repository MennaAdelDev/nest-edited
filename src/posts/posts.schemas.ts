import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { softDelete } from '../common/soft-delete';

@Schema({ timestamps: true })
export class Post {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) author: Types.ObjectId;
  @Prop({ required: true, trim: true, maxlength: 2000 }) content: string;
  @Prop({ type: Date, default: null }) deletedAt: Date | null;
}

@Schema({ timestamps: true })
export class Comment {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) author: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Post', required: true }) post: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Comment', default: null }) parent: Types.ObjectId | null;
  @Prop({ required: true, trim: true, maxlength: 500 }) content: string;
  @Prop({ type: Date, default: null }) deletedAt: Date | null;
}

export const PostSchema = SchemaFactory.createForClass(Post);
export const CommentSchema = SchemaFactory.createForClass(Comment);
PostSchema.plugin(softDelete);
CommentSchema.plugin(softDelete);
