// Run with mongosh through Docker Compose. Only temporary test IDs are removed.
const ssi = db.getSiblingDB("ssi");
ssi.auth("ssi_app", process.env.SSI_APP_PASSWORD);
const names = [
  "providers",
  "environments",
  "templates",
  "resources",
  "workflow_tasks",
  "drift_snapshots",
];
const ids = Object.fromEntries(names.map((name) => [name, new ObjectId()]));
const key = ids.resources.toHexString();
const now = new Date();
function reject(doc, code) {
  try {
    ssi.resources.insertOne(doc);
  } catch (error) {
    if (error.code === code) return;
    throw error;
  }
  throw Error("Unexpected insert success");
}
const invalid = new ObjectId();
const duplicate = new ObjectId();
try {
  ssi.providers.insertOne({
    _id: ids.providers,
    name: key,
    type: "public_cloud",
    api_endpoint: "https://example.invalid",
    tofu_module_ref: "test",
  });
  ssi.environments.insertOne({
    _id: ids.environments,
    name: "dev",
    policies: {},
    owner_group: key,
    allowed_providers: [ids.providers],
  });
  ssi.templates.insertOne({
    _id: ids.templates,
    name: key,
    service: "PostgreSQL",
    version: "1",
    description: "Test",
    ansible_playbook_ref: "test",
  });
  const doc = {
    _id: ids.resources,
    environment_id: ids.environments,
    owner_id: key,
    provider_id: ids.providers,
    template_id: ids.templates,
    type: "managed-service",
    status: "pending",
    spec: { cpu: 4 },
    desired_state: { cpu: 4 },
    created_at: now,
    workflow_id: key,
  };
  ssi.resources.insertOne(doc);
  reject(
    { ...doc, _id: invalid, workflow_id: key + "-bad", status: "bad" },
    121,
  );
  reject({ ...doc, _id: duplicate }, 11000);
  ssi.workflow_tasks.insertOne({
    _id: ids.workflow_tasks,
    resource_id: ids.resources,
    workflow_id: key,
    status: "completed",
    steps: [],
    started_at: now,
    finished_at: now,
  });
  ssi.resources.updateOne(
    { _id: ids.resources },
    { $set: { status: "active", observed_state: { cpu: 4 } } },
  );
  ssi.resources.updateOne(
    { _id: ids.resources },
    { $set: { status: "drifted", observed_state: { cpu: 6 } } },
  );
  ssi.drift_snapshots.insertOne({
    _id: ids.drift_snapshots,
    resource_id: ids.resources,
    detected_at: now,
    diff: { cpu: [4, 6] },
    notified: false,
  });
  if (ssi.resources.findOne({ _id: ids.resources }).status !== "drifted")
    throw Error("Update failed");
  for (const name of names) {
    if (!ssi[name].findOne({ _id: ids[name] })) throw Error(name);
    print(name + ": OK");
  }
  print("Invalid status and duplicate workflow rejected");
} finally {
  ssi.resources.deleteMany({ _id: { $in: [invalid, duplicate] } });
  for (const name of names.reverse()) ssi[name].deleteOne({ _id: ids[name] });
}
