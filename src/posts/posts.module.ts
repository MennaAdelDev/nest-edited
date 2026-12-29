import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, Param, Patch,
  PipeTransform, Post as HttpPost, UseGuards,
} from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { isValidObjectId } from 'mongoose';
import { AuthGuard, UserId } from '../auth/auth';
import { Comment, CommentSchema, Post, PostSchema } from './posts.schemas';
import { PostsService } from './posts.service';

class PostDto {
  @IsString() @IsNotEmpty() @MaxLength(2000) content: string;
}
class CommentDto {
  @IsString() @IsNotEmpty() @MaxLength(500) content: string;
}

@Injectable()
class IdPipe implements PipeTransform {
  transform(value: string) {
    if (!isValidObjectId(value)) throw new BadRequestException('Invalid id');
    return value;
  }
}

@Controller('posts')
@UseGuards(AuthGuard)
class PostsController {
  constructor(private service: PostsService) {}

  @HttpPost()
  create(@UserId() me: string, @Body() dto: PostDto) { return this.service.create(me, dto.content); }

  @Get()
  findAll() { return this.service.findAll(); }

  @Get(':id')
  findOne(@Param('id', IdPipe) id: string) { return this.service.findPost(id); }

  @Patch(':id')
  update(@UserId() me: string, @Param('id', IdPipe) id: string, @Body() dto: PostDto) {
    return this.service.update(me, id, dto.content);
  }

  @Delete(':id') @HttpCode(204)
  remove(@UserId() me: string, @Param('id', IdPipe) id: string) { return this.service.remove(me, id); }

  @Get(':id/comments')
  list(@Param('id', IdPipe) id: string) { return this.service.listComments(id); }

  @HttpPost(':id/comments')
  comment(@UserId() me: string, @Param('id', IdPipe) id: string, @Body() dto: CommentDto) {
    return this.service.addComment(me, id, dto.content);
  }

  @HttpPost(':id/comments/:cid/replies')
  reply(@UserId() me: string, @Param('id', IdPipe) id: string, @Param('cid', IdPipe) cid: string, @Body() dto: CommentDto) {
    return this.service.addComment(me, id, dto.content, cid);
  }

  @Patch(':id/comments/:cid')
  edit(@UserId() me: string, @Param('id', IdPipe) id: string, @Param('cid', IdPipe) cid: string, @Body() dto: CommentDto) {
    return this.service.updateComment(me, id, cid, dto.content);
  }

  @Delete(':id/comments/:cid') @HttpCode(204)
  drop(@UserId() me: string, @Param('id', IdPipe) id: string, @Param('cid', IdPipe) cid: string) {
    return this.service.removeComment(me, id, cid);
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Post.name, schema: PostSchema },
      { name: Comment.name, schema: CommentSchema },
    ]),
  ],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
