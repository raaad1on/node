# Custom Remnawave Node

Текущая сборка: `3.4.6-custom-3`.

Предыдущие сборки `3.4.6-custom-2` и `3.4.1-custom.1` сохраняются отдельно и этим релизом не заменяются. Тег `latest` остаётся на `3.4.6-custom-2`.

## Состав

- Remnawave Node: `3.4.6`
- Xray-core: `v26.12.22-custom.2` из `raaad1on/Xray-core`

Кастом ядра оставляет outbound `blackhole` и поле `statusCode`. Конфиги вида:

```json
{
  "tag": "204",
  "protocol": "blackhole",
  "settings": {
    "response": {
      "type": "http",
      "statusCode": 204
    }
  }
}
```

не переводятся на freedom firewall reply из апстрима 26.12.22.

## TDD для следующих сборок ядра

1. Сначала красные тесты контракта `statusCode`:
   - `infra/conf/blackhole_statuscode_test.go`
   - `proxy/blackhole/blackhole_test.go`
   - `core/blackhole_outbound_test.go`
2. Затем перенос реализации на новый тег Xray.
3. Прогон:

```bash
go test ./infra/conf ./proxy/blackhole ./core -count=1
XRAY_BIN=./xray scripts/smoke-blackhole-204.sh
npm run test:observatory
```

Образы:

- `ghcr.io/raaad1on/remnanode:3.4.6-custom-3` — текущая сборка с observatory
- `ghcr.io/raaad1on/remnanode:3.4.6-custom-2`
- `ghcr.io/raaad1on/remnanode:latest` — тот же контейнер, что `3.4.6-custom-2`
- `ghcr.io/raaad1on/remnanode:3.4.1-custom.1`

## Observatory

`GET /node/stats/get-observatory` доступен с той же JWT-авторизацией, что у `/node/stats/get-system-stats`. Нода читает локальный `/debug/vars` по `metrics.listen` из текущего конфига Xray, порт метрик наружу не публикует и конфиг не меняет.
