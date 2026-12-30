import { hash } from "bcryptjs";
import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;
const name = process.env.ADMIN_NAME?.trim();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!uri || !email || !password) {
  throw new Error("Set MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD in .env.local before seeding.");
}
if (password.length < 12) {
  throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });

try {
  await client.connect();
  const database = client.db("advocate-lawyer");
  const users = database.collection("users");
  await users.createIndex({ email: 1 }, { unique: true });
  await database.collection("workspaceRecords").createIndex({ practiceId: 1, resource: 1, updatedAt: -1 });

  if (await users.findOne({ email })) {
    throw new Error(`An account already exists for ${email}; refusing to replace it.`);
  }

  const now = new Date();
  await users.insertOne({
    _id: new ObjectId(),
    practiceId: new ObjectId(),
    name: name || "Practice Administrator",
    email,
    passwordHash: await hash(password, 12),
    role: "admin",
    accessLevel: "admin",
    phone: "",
    active: true,
    permissions: { cases: true, clients: true, reports: true, calendar: true },
    createdAt: now,
    updatedAt: now,
  });

  console.log(`Administrator account created in the ${database.databaseName} database for ${email}.`);
} finally {
  await client.close();
}
