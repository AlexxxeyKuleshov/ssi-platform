use super::*;
pub fn spec() -> Value {
    let mut api = json!({"openapi":"3.0.3","info":{"title":"SSI Platform · Local API","version":"0.1.0","description":"Локальный CRUD. Authorize → значение SSI_API_TOKEN из backend/api/.env. Изменения затрагивают только документы MongoDB."},"components":{"securitySchemes":{"token":{"type":"http","scheme":"bearer"}}},"paths":{}});
    for n in ["health", "ready"] {
        api["paths"][format!("/api/v1/{n}")] = json!({"get":{"tags":["status"],"summary":n,"responses":{"200":{"description":"OK"},"503":{"description":"Unavailable"}}}});
    }
    for (n, d) in SCHEMA.as_object().unwrap() {
        let mut p = json!({});
        for (k, v) in d["properties"].as_object().unwrap() {
            p[k] = match v["bsonType"].as_str() {
                Some("objectId") => json!({"type":"string","pattern":"^[a-fA-F0-9]{24}$"}),
                Some("date") => json!({"type":"string","format":"date-time"}),
                Some("bool") => json!({"type":"boolean"}),
                Some("array") => {
                    json!({"type":"array","items":if k=="allowed_providers"{json!({"type":"string","pattern":"^[a-fA-F0-9]{24}$"})}else{json!({})}})
                }
                Some("object") => json!({"type":"object","additionalProperties":true}),
                Some(_) => json!({"type":"string","minLength":1}),
                None => json!({"type":"string","enum":v["enum"]}),
            };
        }
        for (method, label, item, code) in [
            ("get", "Список", false, "200"),
            ("get", "По ID", true, "200"),
            ("post", "Создать", false, "201"),
            ("put", "Заменить целиком", true, "200"),
            ("patch", "Изменить поля", true, "200"),
            ("delete", "Удалить", true, "204"),
        ] {
            let url = format!("/api/v1/{n}{}", if item { "/{id}" } else { "" });
            let mut op = json!({"summary":label,"tags":[n],"security":[{"token":[]}],"responses":{"401":{"description":"Требуется токен"},"404":{"description":"Запись не найдена"},"409":{"description":"Конфликт ключей или ссылок"},"422":{"description":"Ошибка данных"}}});
            op["responses"][code] = json!({"description":"Успешно"});
            if item {
                op["parameters"] =
                    json!([{"name":"id","in":"path","required":true,"schema":{"type":"string"}}])
            } else if method == "get" {
                op["parameters"] = json!([{"name":"limit","in":"query","schema":{"type":"integer","minimum":1,"maximum":100,"default":50}},{"name":"offset","in":"query","schema":{"type":"integer","minimum":0}}])
            }
            if matches!(method, "post" | "put" | "patch") {
                let mut schema = json!({"type":"object","properties":p,"additionalProperties":false,"minProperties":1});
                if method != "patch" {
                    schema["required"] = d["required"].clone()
                }
                op["requestBody"] =
                    json!({"required":true,"content":{"application/json":{"schema":schema}}})
            }
            api["paths"][url][method] = op;
        }
    }
    api
}
