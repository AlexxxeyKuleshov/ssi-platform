// Initial schema for a fresh volume. Subsequent changes belong in migrations.
const database = db.getSiblingDB("ssi");
const id = { bsonType: "objectId" };
const str = { bsonType: "string", minLength: 1 };
const obj = { bsonType: "object" };
const date = { bsonType: "date" };
const choice = (...values) => ({ enum: values });

function collection(name, fields, optional = {}) {
  database.createCollection(name, {
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: Object.keys(fields),
        properties: { _id: id, ...fields, ...optional },
      },
    },
  });
  return database.getCollection(name);
}

const providers = collection("providers", {
  name: str,
  type: choice("public_cloud", "on_premise"),
  tofu_module_ref: str,
  api_endpoint: str,
});
providers.createIndex({ name: 1 }, { unique: true });

const environments = collection("environments", {
  name: str,
  policies: obj,
  owner_group: str,
  allowed_providers: { bsonType: "array", items: id, uniqueItems: true },
});
environments.createIndex({ owner_group: 1, name: 1 }, { unique: true });

const templates = collection("templates", {
  name: str,
  service: str,
  ansible_playbook_ref: str,
  version: str,
  description: str,
});
templates.createIndex({ name: 1, version: 1 }, { unique: true });

const resources = collection(
  "resources",
  {
    owner_id: str,
    environment_id: id,
    provider_id: id,
    type: choice("vm", "managed-service"),
    spec: obj,
    status: choice("pending", "provisioning", "active", "drifted", "deleted"),
    workflow_id: str,
    desired_state: obj,
    created_at: date,
  },
  { template_id: id, observed_state: obj },
);
resources.createIndex({ owner_id: 1, created_at: -1 });
resources.createIndex({ environment_id: 1, status: 1 });
resources.createIndex({ workflow_id: 1 }, { unique: true });

const tasks = collection(
  "workflow_tasks",
  {
    resource_id: id,
    workflow_id: str,
    status: choice("running", "retrying", "completed", "failed"),
    steps: { bsonType: "array" },
    started_at: date,
  },
  { finished_at: date },
);
tasks.createIndex({ resource_id: 1, started_at: -1 });
tasks.createIndex({ workflow_id: 1 }, { unique: true });

const snapshots = collection("drift_snapshots", {
  resource_id: id,
  detected_at: date,
  diff: obj,
  notified: { bsonType: "bool" },
});
snapshots.createIndex({ resource_id: 1, detected_at: -1 });

database.createUser({
  user: "ssi_app",
  pwd: process.env.SSI_APP_PASSWORD,
  roles: [{ role: "readWrite", db: "ssi" }],
});
