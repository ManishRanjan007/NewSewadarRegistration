import type { Application, Template, User } from '../types';

/**
 * Storage abstraction. The demo uses IndexedDB (browser); swap in an HTTP implementation
 * that calls the ASP.NET Core + SQL Server API without touching the UI.
 */
export interface ApplicationRepository {
  list(): Promise<Application[]>;
  get(id: number): Promise<Application | undefined>;
  /** Creates a new application, atomically assigns the next form number and applies template defaults. */
  create(createdBy?: string): Promise<Application>;
  save(app: Application): Promise<void>;
  delete(id: number): Promise<void>;
  getNextFormNo(): Promise<number>;
  setNextFormNo(n: number): Promise<void>;
  isFormNoConfigured(): Promise<boolean>;

  getTemplate(): Promise<Template>;
  saveTemplate(t: Template): Promise<void>;

  listUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  findUser(username: string): Promise<User | undefined>;
  saveUser(u: User): Promise<number>;
  deleteUser(id: number): Promise<void>;

  exportAll(): Promise<string>;
  importAll(json: string): Promise<number>;
}
