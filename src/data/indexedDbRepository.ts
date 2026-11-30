import Dexie, { type EntityTable } from 'dexie';
import { emptyApplication, normalizeApplication, normalizeTemplate, type Application, type Template, type User } from '../types';
import type { ApplicationRepository } from './repository';

interface Setting {
  key: string;
  value: unknown;
}

const DEFAULT_START_FORM_NO = 1240;

const db = new Dexie('NewSewadarRegistrationDB') as Dexie & {
  applications: EntityTable<Application, 'id'>;
  settings: EntityTable<Setting, 'key'>;
  users: EntityTable<User, 'id'>;
};

db.version(1).stores({
  applications: '++id, &formNo, status, updatedAt',
  settings: 'key',
});
db.version(2).stores({
  users: '++id, &username',
});

const getSetting = async <T>(key: string, fallback: T): Promise<T> => ((await db.settings.get(key))?.value as T) ?? fallback;

const getTemplate = async (): Promise<Template> => normalizeTemplate(await getSetting<unknown>('template', undefined));

export const indexedDbRepository: ApplicationRepository = {
  async list() {
    return (await db.applications.orderBy('formNo').reverse().toArray()).map(normalizeApplication);
  },
  async get(id) {
    const app = await db.applications.get(id);
    return app && normalizeApplication(app);
  },
  async create(createdBy) {
    return db.transaction('rw', db.applications, db.settings, async () => {
      let formNo = await getSetting('nextFormNo', DEFAULT_START_FORM_NO);
      // Skip numbers already used (e.g. after the counter was manually lowered).
      while (await db.applications.where('formNo').equals(formNo).count()) formNo++;
      const app = emptyApplication(formNo, await getTemplate());
      if (createdBy) app.history[0].by = createdBy;
      app.id = await db.applications.add(app);
      await db.settings.put({ key: 'nextFormNo', value: formNo + 1 });
      return app;
    });
  },
  async save(app) {
    app.updatedAt = new Date().toISOString();
    await db.applications.put(app);
  },
  async delete(id) {
    await db.applications.delete(id);
  },
  getNextFormNo() {
    return getSetting('nextFormNo', DEFAULT_START_FORM_NO);
  },
  async setNextFormNo(n) {
    await db.settings.put({ key: 'nextFormNo', value: n });
    await db.settings.put({ key: 'formNoConfigured', value: 1 });
  },
  async isFormNoConfigured() {
    return !!(await db.settings.get('formNoConfigured'));
  },

  getTemplate,
  async saveTemplate(t) {
    await db.settings.put({ key: 'template', value: t });
  },

  listUsers() {
    return db.users.orderBy('username').toArray();
  },
  getUser(id) {
    return db.users.get(id);
  },
  findUser(username) {
    return db.users.where('username').equals(username.trim().toLowerCase()).first();
  },
  async saveUser(u) {
    u.username = u.username.trim().toLowerCase();
    return (await db.users.put(u)) as number;
  },
  async deleteUser(id) {
    await db.users.delete(id);
  },

  async exportAll() {
    const [applications, settings, users] = await Promise.all([db.applications.toArray(), db.settings.toArray(), db.users.toArray()]);
    return JSON.stringify({ exportedAt: new Date().toISOString(), applications, settings, users });
  },
  async importAll(json) {
    const data = JSON.parse(json) as { applications: Application[]; settings: Setting[]; users?: User[] };
    await db.transaction('rw', db.applications, db.settings, db.users, async () => {
      await db.applications.clear();
      await db.settings.clear();
      await db.applications.bulkAdd(data.applications.map(normalizeApplication));
      await db.settings.bulkAdd(data.settings);
      // Keep current logins if the backup has none, so nobody gets locked out.
      if (data.users?.length) {
        await db.users.clear();
        await db.users.bulkAdd(data.users);
      }
    });
    return data.applications.length;
  },
};
