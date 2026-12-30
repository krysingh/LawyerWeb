import { MongoClient, ObjectId, type Db } from "mongodb";

declare global {
  var lawyerWebMongoClientPromise: Promise<MongoClient> | undefined;
}

export type UserRole = "admin" | "advocate" | "associate" | "clerk" | "staff";

export type UserDocument = {
  _id: ObjectId;
  practiceId: ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  accessLevel: "admin" | "associate";
  phone: string;
  startDate?: string;
  active: boolean;
  permissions: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
};

export type WorkspaceResource = "cases" | "clients" | "hearings" | "calendar" | "reports" | "settings";

export type WorkspaceDocument = {
  _id: ObjectId;
  practiceId: ObjectId;
  resource: WorkspaceResource;
  data: Record<string, unknown>;
  createdBy: ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export type AuditAction = "created" | "updated" | "deleted" | "deactivated";

export type AuditDocument = {
  _id: ObjectId;
  practiceId: ObjectId;
  actorId: ObjectId;
  actorName: string;
  resource: string;
  recordId: string;
  action: AuditAction;
  summary: string;
  changedFields: string[];
  createdAt: Date;
};

export async function getDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MongoDB is not configured. Set MONGODB_URI in .env.local.");
  }

  let clientPromise = globalThis.lawyerWebMongoClientPromise;
  if (!clientPromise) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    clientPromise = client.connect();
    globalThis.lawyerWebMongoClientPromise = clientPromise;
    void clientPromise.catch(() => {
      if (globalThis.lawyerWebMongoClientPromise === clientPromise) {
        globalThis.lawyerWebMongoClientPromise = undefined;
      }
    });
  }

  const client = await clientPromise;
  return client.db("advocate-lawyer");
}

export { ObjectId };
