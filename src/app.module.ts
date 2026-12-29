import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth';
import { DatabaseModule } from './config/database.module';
import { validateEnv } from './config/env';
import { PostsModule } from './posts/posts.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }), DatabaseModule, AuthModule, PostsModule],
})
export class AppModule {}
