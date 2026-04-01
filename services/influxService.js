const axios = require("axios")
const { INFLUX_DB, INFLUX_MEASUREMENT, INFLUX_URL } = require("../config/constants")
const { toInfluxTimeLiteral } = require("../utils/time")

function escapeTagValue(value) {
    return String(value).replace(/'/g, "\\'")
}

function buildWhereClause(device, from, to, options = {}) {
    const { toComparator = "<=" } = options
    let where = `"device" = '${escapeTagValue(device)}'`
    const fromTime = toInfluxTimeLiteral(from)
    const toTime = toInfluxTimeLiteral(to)

    if (fromTime) {
        where += ` AND time >= ${fromTime}`
    }

    if (toTime) {
        where += ` AND time ${toComparator} ${toTime}`
    }

    return where
}

function buildSelectQuery({ selectClause, whereClause, orderBy, limit, offset }) {
    let query = `SELECT ${selectClause} FROM "${INFLUX_MEASUREMENT}" WHERE ${whereClause}`

    if (orderBy) {
        query += ` ORDER BY ${orderBy}`
    }

    if (Number.isFinite(limit)) {
        query += ` LIMIT ${limit}`
    }

    if (Number.isFinite(offset)) {
        query += ` OFFSET ${offset}`
    }

    return query
}

function buildAggregationQuery({ device, selectClause, from, to, toComparator = "<=", orderBy, limit, offset }) {
    const whereClause = buildWhereClause(device, from, to, { toComparator })
    return buildSelectQuery({
        selectClause,
        whereClause,
        orderBy,
        limit,
        offset
    })
}

async function runInfluxQuery(query, epoch = "ms") {
    const response = await axios.get(`${INFLUX_URL}/query`, {
        params: {
            db: INFLUX_DB,
            q: query,
            epoch
        }
    })

    return response.data.results[0]
}

function seriesToObjects(result) {
    if (!result.series || result.series.length === 0) {
        return []
    }

    const series = result.series[0]
    const columns = series.columns
    const values = series.values || []

    return values.map((row) => {
        const rowObject = {}
        columns.forEach((column, index) => {
            rowObject[column] = row[index]
        })
        return rowObject
    })
}

async function fetchRows(device, from, to, options = {}) {
    const { fields = "*", order = "DESC", limit, offset } = options
    const query = buildAggregationQuery({
        device,
        selectClause: fields,
        from,
        to,
        orderBy: `time ${order}`,
        limit,
        offset
    })

    const result = await runInfluxQuery(query)
    return seriesToObjects(result)
}

async function fetchDevices() {
    const result = await runInfluxQuery(`SHOW TAG VALUES FROM "${INFLUX_MEASUREMENT}" WITH KEY = "device"`)
    if (!result.series || result.series.length === 0) {
        return []
    }

    return result.series[0].values.map((row) => row[1])
}

async function fetchSensors() {
    const result = await runInfluxQuery(`SHOW FIELD KEYS FROM "${INFLUX_MEASUREMENT}"`)
    if (!result.series || result.series.length === 0) {
        return []
    }

    const sensorNames = new Set()

    result.series[0].values.forEach((row) => {
        const fieldName = row[0]
        if (fieldName === "arrivedAt") {
            return
        }

        if (fieldName.endsWith("_value_string")) {
            sensorNames.add(fieldName.slice(0, -13))
            return
        }

        sensorNames.add(fieldName)
    })

    return [...sensorNames]
}

async function fetchFieldKeys() {
    const result = await runInfluxQuery(`SHOW FIELD KEYS FROM "${INFLUX_MEASUREMENT}"`)
    if (!result.series || result.series.length === 0) {
        return []
    }

    return result.series[0].values.map((row) => row[0]).filter(Boolean)
}

module.exports = {
    buildWhereClause,
    buildSelectQuery,
    buildAggregationQuery,
    runInfluxQuery,
    seriesToObjects,
    fetchRows,
    fetchDevices,
    fetchSensors,
    fetchFieldKeys
}