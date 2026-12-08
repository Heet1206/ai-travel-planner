
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Please add MONGODB_URI to .env.local");
}

const mongoUri: string = uri;
const options = {};

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

async function getMongoClient(): Promise<MongoClient> {
  if (!global._mongoClientPromise) {
    const client = new MongoClient(mongoUri, options);
    const connection = client
      .connect()
      .then(() => client)
      .catch((error: unknown) => {
        global._mongoClientPromise = undefined;
        throw error;
      });

    global._mongoClientPromise = connection;
  }

  return global._mongoClientPromise;
}

export default getMongoClient;
