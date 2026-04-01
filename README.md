# Device Data Aggregation & Monitoring System

Node.js backend for ingesting IoT sensor data over MQTT, storing it in InfluxDB, caching device status in Redis, and exposing analytics/export APIs.

## Overview

This project provides:

- MQTT subscriber to receive device telemetry.
- InfluxDB write path for time-series sensor data.
- Redis-backed device status tracking (ACTIVE/INACTIVE).
- REST APIs for raw data, operator-based stats, dynamic aggregation, and Excel exports.
- Test publishers for numeric and string-form sensor payloads.

## Tech Stack

- Node.js + Express
- MQTT (`mqtt` npm package)
- InfluxDB (HTTP write/query)
- Redis
- ExcelJS for report generation

## Project Structure

```
.
|-- config/
|   `-- constants.js
|-- routes/
|   |-- dataRoutes.js
|   `-- metaRoutes.js
|-- services/
|   |-- aggregationService.js
|   |-- caching.js
|   |-- deviceProfileService.js
|   |-- excelService.js
|   |-- fieldResolution.js
|   |-- influxService.js
|   |-- normalization.js
|   |-- operatorMath.js
|   |-- operatorService.js
|   |-- queryExecutor.js
|   |-- timeUtils.js
|   |-- transformations.js
|   `-- validators.js
|-- utils/
|   |-- csv.js
|   `-- time.js
|-- influx.js
|-- mqttSubscriber.js
|-- redisClient.js
|-- server.js
|-- downloadReport.js
|-- test.js
`-- test_string_device.js
```

## Data Flow

1. Device publishes JSON to MQTT topic `devicesIn/{deviceId}/data`.
2. `mqttSubscriber.js` receives and validates payload.
3. Data is converted to Influx line protocol and written to InfluxDB.
4. Device heartbeat/status metadata is updated in Redis.
5. REST API reads Influx data and returns raw/operator/aggregation responses.
6. Excel endpoints generate downloadable `.xlsx` reports.

## Prerequisites

- Node.js 18+
- npm
- InfluxDB running at `http://127.0.0.1:8086`
- Redis running at `redis://127.0.0.1:6379`
- MQTT broker on `127.0.0.1:1883`

## Installation

```bash
npm install
```

## Configuration

Current defaults are mostly hardcoded in code files.

- API port: `PORT` (default `3000`) in `config/constants.js`
- Influx measurement: `INFLUX_MEASUREMENT` (default `sensor_data`)
- Influx DB write URL in `influx.js`: `http://127.0.0.1:8086/write?db=iot_data&precision=ms`
- Redis URL in `redisClient.js`: `redis://127.0.0.1:6379`
- MQTT config in `mqttSubscriber.js`:
  - host `127.0.0.1`
  - port `1883`
  - username `admin`
  - password `server$4321`

If needed, update these values in source files for your environment.

## Run The System

1. Start InfluxDB, Redis, and MQTT broker.
2. Start MQTT subscriber (ingestion worker):

```bash
node mqttSubscriber.js
```

3. Start API server:

```bash
node server.js
```

4. Publish sample data (optional):

```bash
node test.js
```

5. Publish string-value sample data (optional):

```bash
npm run publish:string
```

## MQTT Payload Format

Topic:

```
devicesIn/<deviceId>/data
```

Example payload:

```json
{
  "device": "INEM_DEMO",
  "time": 1773000000000,
  "data": [
    { "tag": "VOLTS1", "value": 231.45 },
    { "tag": "CUR1", "value": 15.31 },
    { "tag": "PF1", "value": 0.98 }
  ]
}
```

## API Endpoints

Base URL: `http://localhost:3000/api`

- `GET /devices` - list device IDs
- `GET /sensors` - list sensor fields
- `GET /device-status?device=INEM_DEMO` - latest status from Redis
- `GET /data?device=INEM_DEMO&operator=all` - paginated data with stats
- `GET /operators?device=INEM_DEMO&operator=max` - operator stats
- `GET /data/excel?device=INEM_DEMO&operator=consumption` - operator Excel
- `GET /data/excel/raw?device=INEM_DEMO` - raw Excel
- `GET /aggregation?deviceId=INEM_DEMO&sensor=temperature&periodicity=hourly&startTime=2026-03-25T00:15:00+05:30&endTime=2026-03-26T05:45:00+05:30&operators=min,max,avg,consumption`

### Time Parameters

Supported query time formats:

- Epoch milliseconds
- IST style date/time accepted by API validation
- ISO format for aggregation endpoint with `+05:30`

## Report Download Script

Generate and download reports from API:

```bash
npm run report
```

Optional environment variables:

- `DEVICE_ID` (default `INEM_DEMO`)
- `START_TIME`
- `END_TIME`
- `OPERATOR` (default `all`)
- `API_BASE_URL` (default `http://127.0.0.1:3000`)
- `PREVIEW_JSON` (`true` by default)

## Notes

- Redis key `device_timeout` is initialized to `7000` ms at startup.
- Device status is published by subscriber to `devicesOut/{deviceId}/status`.
- String payload support writes `<tag>_value_string` fields for string devices.

## First Commit Suggestion

```bash
git init
git branch -M main
git remote add origin https://github.com/vivek1918/Device-Data-Aggregation-Monitoring-System.git
git add .
git commit -m "Initial commit: device data aggregation and monitoring system"
git push -u origin main
```

## License

ISC
