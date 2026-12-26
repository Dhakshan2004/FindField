import { MongoClient, type Collection, type Db } from 'mongodb';

export interface SessionDocument {
  id: string;
  title: string;
  modalities: string;
  score: number;
  verdict: string;
  date: string;
  mismatchTime?: string;
  mismatchExplanation: string;
  summaryVerdict: string;
  positiveMoment: { time: string; desc: string };
  negativeMoment: { time: string; desc: string };
  scores: { text: number; voice: number; video: number };
  emotions: { name: string; pct: number; grad: string }[];
  timeline: {
    time: string;
    text: number;
    voice: number;
    video: number;
    sentence: string;
    emotion: string;
    auCodes?: string;
  }[];
  createdAt: Date;
}

const DEFAULT_DB_NAME = 'findfield';

let client: MongoClient | null = null;
let dbInstance: Db | null = null;
let indexesEnsured = false;

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim();
  return Boolean(uri && (uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://')));
}

export async function getSessionsCollection(): Promise<Collection<SessionDocument>> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://'))) {
    throw new Error('MONGO_NOT_CONFIGURED');
  }

  if (!client || !dbInstance) {
    client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    await client.connect();
    const dbName = process.env.MONGODB_DB_NAME?.trim() || DEFAULT_DB_NAME;
    dbInstance = client.db(dbName);
  }

  const col = dbInstance.collection<SessionDocument>('sessions');
  if (!indexesEnsured) {
    await col.createIndex({ id: 1 }, { unique: true });
    await col.createIndex({ createdAt: -1 });
    indexesEnsured = true;
  }

  return col;
}

export async function closeMongoConnection(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    dbInstance = null;
    indexesEnsured = false;
  }
}
