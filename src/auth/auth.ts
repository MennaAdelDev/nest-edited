import {
  Body, CanActivate, ConflictException, Controller, createParamDecorator, ExecutionContext,
  Injectable, Module, Post, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { InjectModel, MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Model } from 'mongoose';

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ required: true, unique: true, lowercase: true, trim: true }) email: string;
  @Prop({ required: true, select: false }) password: string;
}
const UserSchema = SchemaFactory.createForClass(User);

class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}
class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(60) name: string;
  @IsEmail() email: string;
  @MinLength(8) @MaxLength(72) @Matches(/^(?=.*[A-Za-z])(?=.*\d)/, { message: 'password needs a letter and a number' })
  password: string;
}

@Injectable()
class AuthService {
  constructor(@InjectModel(User.name) private users: Model<User>, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    try {
      const user = await this.users.create({ ...dto, password: await bcrypt.hash(dto.password, 12) });
      return { id: user.id, name: user.name, email: user.email };
    } catch (e: any) {
      if (e.code === 11000) throw new ConflictException('Email already in use');
      throw e;
    }
  }

  async login({ email, password }: LoginDto) {
    const user = await this.users.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return { accessToken: await this.jwt.signAsync({ sub: user.id }) };
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const [type, token] = (req.headers.authorization ?? '').split(' ');
    try {
      if (type !== 'Bearer') throw new Error();
      req.userId = (await this.jwt.verifyAsync(token)).sub;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}

export const UserId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().userId,
);

@Controller('auth')
class AuthController {
  constructor(private auth: AuthService) {}
  @Post('register') register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post('login') login(@Body() dto: LoginDto) { return this.auth.login(dto); }
}

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: c.get('JWT_TTL', '1h') as any },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
