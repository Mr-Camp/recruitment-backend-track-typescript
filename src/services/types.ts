export type Role = 'ADMIN' | 'USER';

export interface Actor {
  id: number;
  role: Role;
}

