# Custom Remnawave Node

Текущая сборка: `3.4.6-custom-2`.

Предыдущая сборка `3.4.1-custom.1` сохраняется отдельно и этим релизом не заменяется.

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
```

Образы:
- `ghcr.io/raaad1on/remnanode:3.4.6-custom-2`
- `ghcr.io/raaad1on/remnanode:latest`

Тег `3.4.1-custom.1` остаётся на предыдущем контейнере.
