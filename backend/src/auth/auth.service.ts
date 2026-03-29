import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DB } from '../database/database.module';
import { Pool } from 'pg';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Pool,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const res = await this.db.query(
      'SELECT id, email, password_hash, store_id FROM users WHERE email = $1 LIMIT 1',
      [email]
    );
    const user = res.rows[0];
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const token = this.jwtService.sign({
      sub: user.id, email: user.email, storeId: user.store_id,
    });

    return {
      access_token: token,
      user: { id: user.id, email: user.email, store_id: user.store_id },
    };
  }
}