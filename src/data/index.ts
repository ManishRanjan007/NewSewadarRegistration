import { indexedDbRepository } from './indexedDbRepository';
import type { ApplicationRepository } from './repository';

// Switch to an API-backed repository (SQL Server) here after the demo.
export const repo: ApplicationRepository = indexedDbRepository;
