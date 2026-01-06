export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface JwtPayload {
  sub: string; // User ID
  email: string;
  username: string;
  role: string;
  iat?: number; // Issued at
  exp?: number; // Expiration time
}
