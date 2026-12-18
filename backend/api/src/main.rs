use axum::{
    Json, Router,
    extract::{Path, Query, Request, State},
    http::StatusCode as Code,
    middleware::{self, Next},
    response::{Html, IntoResponse, Response},
    routing::get,
};
use mongodb::{
    Client, Database,
    bson::{Bson, DateTime, Document, doc, oid::ObjectId},
};
use serde_json::{Value, json};
use std::sync::{Arc, LazyLock};
use subtle::ConstantTimeEq;
use tokio::sync::Mutex;
use tower_http::services::ServeDir;
mod docs;

static SCHEMA: LazyLock<Value> =
    LazyLock::new(|| serde_json::from_str(include_str!("../schema.json")).unwrap());
#[derive(Clone)]
struct App {
    db: Database,
    writes: Arc<Mutex<()>>,
    token: Arc<String>,
}
struct Error(Code, &'static str);
type Result<T> = std::result::Result<T, Error>;
const BAD: Error = Error(Code::UNPROCESSABLE_ENTITY, "Invalid fields or types");
const MISSING: Error = Error(Code::NOT_FOUND, "Not found");
const LINK: Error = Error(Code::CONFLICT, "Missing or conflicting reference");
impl IntoResponse for Error {
    fn into_response(self) -> Response {
        (self.0, Json(json!({"error":self.1}))).into_response()
    }
}
impl From<mongodb::error::Error> for Error {
    fn from(e: mongodb::error::Error) -> Self {
        use mongodb::error::{ErrorKind, WriteFailure};
        if let ErrorKind::Write(WriteFailure::WriteError(w)) = &*e.kind {
            match w.code {
                11000 => return Error(Code::CONFLICT, "Duplicate key"),
                121 => return BAD,
                _ => {}
            }
        }
        Error(Code::SERVICE_UNAVAILABLE, "Database operation failed")
    }
}
async fn auth(State(a): State<App>, req: Request, next: Next) -> Result<Response> {
    let t = req
        .headers()
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.strip_prefix("Bearer "))
        .unwrap_or("");
    if !bool::from(t.as_bytes().ct_eq(a.token.as_bytes())) {
        return Err(Error(Code::UNAUTHORIZED, "Bearer token required"));
    }
    Ok(next.run(req).await)
}
fn oid(s: &str) -> Result<ObjectId> {
    ObjectId::parse_str(s).map_err(|_| Error(Code::BAD_REQUEST, "Invalid ObjectId"))
}
fn plain(v: Bson) -> Value {
    match v {
        Bson::ObjectId(id) => json!(id.to_hex()),
        Bson::DateTime(dt) => json!(dt.try_to_rfc3339_string().ok()),
        Bson::Array(v) => Value::Array(v.into_iter().map(plain).collect()),
        Bson::Document(d) => Value::Object(d.into_iter().map(|(k, v)| (k, plain(v))).collect()),
        x => x.into_relaxed_extjson(),
    }
}
fn encode(v: &Value) -> Result<Bson> {
    match v {
        Value::Object(m) => {
            let mut d = Document::new();
            for (k, v) in m {
                if k.starts_with('$') || k.contains(['.', '\0']) {
                    return Err(BAD);
                }
                d.insert(k, encode(v)?);
            }
            Ok(d.into())
        }
        Value::Array(l) => Ok(Bson::Array(l.iter().map(encode).collect::<Result<_>>()?)),
        _ => mongodb::bson::to_bson(v).map_err(|_| BAD),
    }
}
fn fields(n: &str, v: Value) -> Result<Document> {
    let mut d = Document::new();
    for (k, v) in v.as_object().ok_or(BAD)? {
        let prop = SCHEMA[n]["properties"].get(k).ok_or(BAD)?;
        let val = match prop["bsonType"].as_str() {
            Some("objectId") => Bson::ObjectId(oid(v.as_str().ok_or(BAD)?)?),
            Some("date") => Bson::DateTime(
                DateTime::parse_rfc3339_str(v.as_str().ok_or(BAD)?).map_err(|_| BAD)?,
            ),
            Some("array") if k == "allowed_providers" => Bson::Array(
                v.as_array()
                    .ok_or(BAD)?
                    .iter()
                    .map(|x| oid(x.as_str().ok_or(BAD)?).map(Bson::ObjectId))
                    .collect::<Result<_>>()?,
            ),
            _ => encode(v)?,
        };
        d.insert(k, val);
    }
    if d.is_empty() {
        return Err(BAD);
    }
    Ok(d)
}
impl App {
    fn col(&self, n: &str) -> Result<mongodb::Collection<Document>> {
        if SCHEMA.get(n).is_none() {
            return Err(MISSING);
        }
        Ok(self.db.collection(n))
    }
    async fn exists(&self, n: &str, f: Document) -> Result<bool> {
        Ok(self.col(n)?.find_one(f).await?.is_some())
    }
    async fn check(&self, n: &str, id: ObjectId, d: &Document) -> Result<()> {
        for (k, target) in [
            ("resource_id", "resources"),
            ("provider_id", "providers"),
            ("template_id", "templates"),
            ("environment_id", "environments"),
        ] {
            if let Ok(key) = d.get_object_id(k) {
                let mut filter = doc! {"_id":key};
                if k == "environment_id" {
                    filter.insert(
                        "allowed_providers",
                        d.get_object_id("provider_id").map_err(|_| BAD)?,
                    );
                }
                if !self.exists(target, filter).await? {
                    return Err(LINK);
                }
            }
        }
        if n == "environments" {
            let list = d.get_array("allowed_providers").map_err(|_| BAD)?;
            if self
                .col("providers")?
                .count_documents(doc! {"_id":{"$in":list.clone()}})
                .await?
                != list.len() as u64
            {
                return Err(LINK);
            }
            if self
                .exists(
                    "resources",
                    doc! {"environment_id":id,"provider_id":{"$nin":list.clone()}},
                )
                .await?
            {
                return Err(LINK);
            }
        }
        Ok(())
    }
}
#[derive(serde::Deserialize)]
struct Page {
    limit: Option<i64>,
    offset: Option<u64>,
}
async fn list(
    State(a): State<App>,
    Path(n): Path<String>,
    Query(q): Query<Page>,
) -> Result<Json<Vec<Value>>> {
    let limit = q.limit.unwrap_or(50);
    if !(1..=100).contains(&limit) {
        return Err(BAD);
    }
    let mut c = a
        .col(&n)?
        .find(doc! {})
        .sort(doc! {"_id":1})
        .limit(limit)
        .skip(q.offset.unwrap_or(0))
        .await?;
    let mut out = vec![];
    while c.advance().await? {
        out.push(plain(Bson::Document(c.deserialize_current()?)))
    }
    Ok(Json(out))
}
async fn one(State(a): State<App>, Path((n, s)): Path<(String, String)>) -> Result<Json<Value>> {
    Ok(Json(plain(
        a.col(&n)?
            .find_one(doc! {"_id":oid(&s)?})
            .await?
            .ok_or(MISSING)?
            .into(),
    )))
}
async fn create(
    State(a): State<App>,
    Path(n): Path<String>,
    Json(v): Json<Value>,
) -> Result<(Code, Json<Value>)> {
    let c = a.col(&n)?;
    let mut d = fields(&n, v)?;
    let id = ObjectId::new();
    d.insert("_id", id);
    let _guard = a.writes.lock().await;
    a.check(&n, id, &d).await?;
    c.insert_one(&d).await?;
    Ok((Code::CREATED, Json(plain(d.into()))))
}
async fn update(
    State(a): State<App>,
    Path((n, s)): Path<(String, String)>,
    method: axum::http::Method,
    Json(v): Json<Value>,
) -> Result<Json<Value>> {
    let id = oid(&s)?;
    let c = a.col(&n)?;
    let f = doc! {"_id":id};
    let changes = fields(&n, v)?;
    let _guard = a.writes.lock().await;
    let old = c.find_one(f.clone()).await?.ok_or(MISSING)?;
    let mut d = if method == axum::http::Method::PATCH {
        old
    } else {
        f.clone()
    };
    d.extend(changes);
    a.check(&n, id, &d).await?;
    if c.replace_one(f, &d).await?.matched_count == 0 {
        return Err(MISSING);
    }
    Ok(Json(plain(d.into())))
}
async fn remove(State(a): State<App>, Path((n, s)): Path<(String, String)>) -> Result<Code> {
    let id = oid(&s)?;
    let c = a.col(&n)?;
    let _guard = a.writes.lock().await;
    for (parent, child, key) in [
        ("providers", "environments", "allowed_providers"),
        ("providers", "resources", "provider_id"),
        ("templates", "resources", "template_id"),
        ("environments", "resources", "environment_id"),
        ("resources", "workflow_tasks", "resource_id"),
        ("resources", "drift_snapshots", "resource_id"),
    ] {
        if parent == n && a.exists(child, doc! {(key):id}).await? {
            return Err(LINK);
        }
    }
    if c.delete_one(doc! {"_id":id}).await?.deleted_count == 0 {
        return Err(MISSING);
    }
    Ok(Code::NO_CONTENT)
}
async fn ready(State(a): State<App>) -> impl IntoResponse {
    let mongo = a.db.run_command(doc! {"ping":1}).await.is_ok();
    let storage = tokio::time::timeout(std::time::Duration::from_secs(2), async {
        use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
        let mut s = tokio::net::TcpStream::connect("127.0.0.1:9000").await?;
        s.write_all(
            b"GET /minio/health/live HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
        )
        .await?;
        let mut line = String::new();
        BufReader::new(s).read_line(&mut line).await?;
        Ok::<_, std::io::Error>(line.starts_with("HTTP/1.1 200 "))
    })
    .await;
    let minio = matches!(storage, Ok(Ok(true)));
    (
        if mongo {
            Code::OK
        } else {
            Code::SERVICE_UNAVAILABLE
        },
        Json(json!({"mongodb":mongo,"minio":minio})),
    )
}
#[tokio::main]
async fn main() {
    let password = std::env::var("SSI_APP_PASSWORD").unwrap();
    let token = std::env::var("SSI_API_TOKEN").unwrap();
    assert!(token.len() >= 32);
    let db = Client::with_uri_str(format!(
        "mongodb://ssi_app:{password}@127.0.0.1:27017/ssi?serverSelectionTimeoutMS=2500"
    ))
    .await
    .expect("MongoDB config")
    .database("ssi");
    let a = App {
        db,
        writes: Arc::default(),
        token: Arc::new(token),
    };
    let app = Router::new()
        .route("/api/v1/{name}", get(list).post(create))
        .route(
            "/api/v1/{name}/{id}",
            get(one).put(update).patch(update).delete(remove),
        )
        .route_layer(middleware::from_fn_with_state(a.clone(), auth))
        .route(
            "/api/v1/health",
            get(|| async { Json(json!({"status":"ok"})) }),
        )
        .route("/api/v1/ready", get(ready))
        .route("/openapi.json", get(|| async { Json(docs::spec()) }))
        .route(
            "/docs",
            get(|| async { Html(include_str!("../docs.html")) }),
        )
        .nest_service(
            "/ui",
            ServeDir::new("target/ui/node_modules/swagger-ui-dist"),
        )
        .with_state(a);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8088")
        .await
        .unwrap();
    axum::serve(listener, app).await.unwrap()
}
