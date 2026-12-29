import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Comment, Post } from './posts.schemas';

@Injectable()
export class PostsService {
  constructor(
    @InjectModel(Post.name) private posts: Model<Post>,
    @InjectModel(Comment.name) private comments: Model<Comment>,
  ) {}

  create(userId: string, content: string) {
    return this.posts.create({ author: new Types.ObjectId(userId), content });
  }

  findAll() {
    return this.posts.find().sort({ createdAt: -1 }).limit(20).populate('author', 'name');
  }

  async findPost(id: string) {
    const post = await this.posts.findById(id);
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async update(userId: string, id: string, content: string) {
    const post = await this.findPost(id);
    this.assertOwner(post.author, userId);
    post.content = content;
    return post.save();
  }

  async remove(userId: string, id: string) {
    const post = await this.findPost(id);
    this.assertOwner(post.author, userId);
    const deletedAt = new Date();
    await this.comments.updateMany({ post: post._id }, { deletedAt });
    await this.posts.updateOne({ _id: post._id }, { deletedAt });
  }

  async addComment(userId: string, postId: string, content: string, parentId?: string) {
    const post = await this.findPost(postId);
    if (parentId && (await this.findComment(postId, parentId)).parent) {
      throw new BadRequestException('Cannot reply to a reply');
    }
    return this.comments.create({
      author: new Types.ObjectId(userId),
      post: post._id,
      parent: parentId ? new Types.ObjectId(parentId) : null,
      content,
    });
  }

  async listComments(postId: string) {
    await this.findPost(postId);
    return this.comments.find({ post: new Types.ObjectId(postId) }).sort({ createdAt: 1 }).populate('author', 'name');
  }

  async updateComment(userId: string, postId: string, id: string, content: string) {
    const comment = await this.findComment(postId, id);
    this.assertOwner(comment.author, userId);
    comment.content = content;
    return comment.save();
  }

  async removeComment(userId: string, postId: string, id: string) {
    const comment = await this.findComment(postId, id);
    this.assertOwner(comment.author, userId);
    await this.comments.updateMany({ $or: [{ _id: comment._id }, { parent: comment._id }] }, { deletedAt: new Date() });
  }

  private async findComment(postId: string, id: string) {
    await this.findPost(postId);
    const comment = await this.comments.findOne({ _id: id, post: new Types.ObjectId(postId) });
    if (!comment) throw new NotFoundException('Comment not found');
    return comment;
  }

  private assertOwner(author: Types.ObjectId, userId: string) {
    if (String(author) !== userId) throw new ForbiddenException('Not yours');
  }
}
