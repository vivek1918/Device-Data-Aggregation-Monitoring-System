const PORT = parseInt(process.env.PORT, 10) || 3000

const INFLUX_URL = "http://127.0.0.1:8086"
const INFLUX_DB = "iot_data"
const INFLUX_MEASUREMENT = process.env.INFLUX_MEASUREMENT || "sensor_data"

const SUPPORTED_OPERATORS = [
    "all",
    "count",
    "avg",
    "mean",
    "min",
    "max",
    "consumption",
    "first",
    "last"
]

const AGGREGATION_OPERATORS = ["min", "max", "avg", "mean", "consumption"]

const EXCLUDED_OPERATOR_FIELDS = ["ACTIVE", "arrivedAt"]

module.exports = {
    PORT,
    INFLUX_URL,
    INFLUX_DB,
    INFLUX_MEASUREMENT,
    SUPPORTED_OPERATORS,
    AGGREGATION_OPERATORS,
    EXCLUDED_OPERATOR_FIELDS
}