// Display-only local fixtures. There are no real cloud credentials or deployments.
const ssi = db.getSiblingDB("ssi");
ssi.auth("ssi_app", process.env.SSI_APP_PASSWORD);
const providers = [];
for (const [name, slug] of [
  ["Yandex Cloud", "yandex-cloud"],
  ["Cloud.ru", "cloud-ru"],
]) {
  const provider = ssi.providers.findOneAndUpdate(
    { name },
    {
      $setOnInsert: {
        type: "public_cloud",
        tofu_module_ref: "infra/opentofu/modules/" + slug,
        api_endpoint: "https://" + slug + ".example.invalid",
      },
    },
    { upsert: true, returnDocument: "after" },
  );
  providers.push(provider._id);
}
for (const name of ["dev", "test"]) {
  ssi.environments.updateOne(
    { name, owner_group: "ssi-demo" },
    {
      $setOnInsert: {
        allowed_providers: providers,
        policies: { max_cpu: 4, max_ram_gb: 8 },
      },
    },
    { upsert: true },
  );
}
for (const [name, role, description] of [
  ["PostgreSQL", "postgresql", "Реляционная база данных"],
  ["MongoDB", "mongodb", "Документная база данных"],
  ["MinIO", "minio", "Объектное хранилище"],
  ["ELK Stack", "elk", "Сбор и анализ логов"],
]) {
  ssi.templates.updateOne(
    { name, version: "demo-1" },
    {
      $setOnInsert: {
        service: name,
        description,
        ansible_playbook_ref: "infra/ansible/roles/" + role,
      },
    },
    { upsert: true },
  );
}
