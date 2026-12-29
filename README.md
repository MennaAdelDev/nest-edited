# Social App (NestJS)
`cp .env.example .env`, then `npm install && npm run build && npm start` (needs MongoDB).

- Database configuration: `ConfigModule` with env validation + `MongooseModule.forRootAsync` (`src/config`)
- Auth: `POST /api/v1/auth/register`, `/login` (bcrypt + JWT, `AuthGuard`)
- Posts CRUD: `/api/v1/posts`, `/posts/:id`
- Comments & replies: `/posts/:id/comments`, `/comments/:cid`, `/comments/:cid/replies`
- DTO validation with `ValidationPipe`; soft delete with Mongoose query hooks
