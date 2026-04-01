const express = require("express")
const { query, validationResult } = require("express-validator")
const { SUPPORTED_OPERATORS, AGGREGATION_OPERATORS } = require("../config/constants")
const { fetchRows } = require("../services/influxService")
const { writeOperatorWorkbook, writeRawWorkbook } = require("../services/excelService")
const { buildOperatorStats } = require("../services/operatorService")
const { parseQueryTimeValue, parseTimeRange } = require("../utils/time")
const { getDynamicAggregation } = require("../services/aggregationService")
const { parseCsvValues, toCsvString } = require("../utils/csv")

const router = express.Router()
const MIN_TIMESTAMP_MS = 946684800000
const MAX_TIMESTAMP_MS = 4102444800000
const IST_ISO_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?\+05:30$/

function normalizeIstIsoValue(value) {
    return String(value).trim().replace(/[+\s]+05:30$/, "+05:30")
}

function parseIstIsoToMs(value) {
    const normalizedValue = normalizeIstIsoValue(value)
    if (!IST_ISO_REGEX.test(normalizedValue)) {
        return NaN
    }

    return Date.parse(normalizedValue)
}

function getSensorList(sensors) {
    return parseCsvValues(sensors)
}

const operatorValidation = query("operator")
    .optional({ values: "falsy" })
    .trim()
    .toLowerCase()
    .isIn(SUPPORTED_OPERATORS)
    .withMessage(`operator must be one of: ${SUPPORTED_OPERATORS.join(", ")}`)

const deviceValidation = query("device")
    .exists({ checkFalsy: true })
    .withMessage("device query parameter is required")
    .bail()
    .custom((value) => typeof value === "string" && value.trim().length > 0)
    .withMessage("device must be a non-empty string")
    .customSanitizer((value) => String(value).trim())

const sensorsValidation = query("sensors")
    .optional({ values: "falsy" })
    .customSanitizer((value) => toCsvString(parseCsvValues(value)))
    .matches(/^[A-Za-z0-9_]+(?:,[A-Za-z0-9_]+)*$/)
    .withMessage("sensors must be comma-separated values using only letters, numbers, and underscore")

const TIME_FORMAT_MESSAGE = "use epoch milliseconds or IST 24-hour format YYYY-MM-DD HH:mm:ss"

const fromValidation = query(["from", "startTime", "StartTime", "start", "Start"])
    .optional({ values: "falsy" })
    .custom((value) => {
        const parsedValue = parseQueryTimeValue(value)
        return Number.isFinite(parsedValue) && parsedValue >= MIN_TIMESTAMP_MS && parsedValue <= MAX_TIMESTAMP_MS
    })
    .withMessage(`from must be between ${MIN_TIMESTAMP_MS} and ${MAX_TIMESTAMP_MS}; ${TIME_FORMAT_MESSAGE}`)

const toValidation = query(["to", "endTime", "EndTime", "EndTIme", "end", "End"])
    .optional({ values: "falsy" })
    .custom((value) => {
        const parsedValue = parseQueryTimeValue(value)
        return Number.isFinite(parsedValue) && parsedValue >= MIN_TIMESTAMP_MS && parsedValue <= MAX_TIMESTAMP_MS
    })
    .withMessage(`to must be between ${MIN_TIMESTAMP_MS} and ${MAX_TIMESTAMP_MS}; ${TIME_FORMAT_MESSAGE}`)
    .bail()
    .custom((_value, { req }) => {
        const { from, to } = parseTimeRange(req.query)
        if (!from || !to) {
            return true
        }

        return Number(from) <= Number(to)
    })
    .withMessage("from must be less than or equal to to")

const pageValidation = query("page")
    .optional({ values: "falsy" })
    .isInt({ min: 1 })
    .withMessage("page must be an integer greater than or equal to 1")

const limitValidation = query("limit")
    .optional({ values: "falsy" })
    .isInt({ min: 1, max: 5000 })
    .withMessage("limit must be an integer between 1 and 5000")

const validateQuery = (validations) => [
    ...validations,
    (request, response, next) => {
        const errors = validationResult(request)
        if (!errors.isEmpty()) {
            return response.status(400).json({
                error: "Validation failed",
                details: errors.array().map((item) => ({
                    field: item.path,
                    message: item.msg
                }))
            })
        }

        const operator = request.query.operator || "all"
        const sensors = request.query.sensors || ""
        const sensorList = getSensorList(sensors)
        const page = Math.max(parseInt(request.query.page, 10) || 1, 1)
        const limit = Math.min(Math.max(parseInt(request.query.limit, 10) || 100, 1), 5000)
        const { from, to } = parseTimeRange(request.query)

        request.normalizedQuery = {
            device: request.query.device,
            operator,
            sensors,
            sensorList,
            from,
            to,
            page,
            limit,
            offset: (page - 1) * limit
        }

        return next()
    }
]

const dataRouteValidation = validateQuery([
    deviceValidation,
    operatorValidation,
    sensorsValidation,
    fromValidation,
    toValidation,
    pageValidation,
    limitValidation
])

const operatorsRouteValidation = validateQuery([
    deviceValidation,
    operatorValidation,
    fromValidation,
    toValidation
])

const excelRouteValidation = validateQuery([
    deviceValidation,
    operatorValidation,
    sensorsValidation,
    fromValidation,
    toValidation
])

const rawExcelRouteValidation = validateQuery([
    deviceValidation,
    sensorsValidation,
    fromValidation,
    toValidation
])

const aggregationRouteValidation = [
    query("deviceId")
        .exists({ checkFalsy: true })
        .withMessage("deviceId query parameter is required")
        .bail()
        .customSanitizer((value) => String(value).trim()),
    query("sensor")
        .exists({ checkFalsy: true })
        .withMessage("sensor query parameter is required")
        .bail()
        .customSanitizer((value) => {
            return toCsvString(parseCsvValues(value, { unique: true }))
        }),
    query("periodicity")
        .exists({ checkFalsy: true })
        .withMessage("periodicity query parameter is required")
        .bail()
        .trim()
        .toLowerCase()
        .isIn(["hourly", "daily"])
        .withMessage("periodicity must be either 'hourly' or 'daily'"),
    query("startTime")
        .exists({ checkFalsy: true })
        .withMessage("startTime query parameter is required")
        .bail()
        .customSanitizer((value) => normalizeIstIsoValue(value))
        .custom((value) => IST_ISO_REGEX.test(value))
        .withMessage("startTime must be an ISO string in IST (+05:30)"),
    query("endTime")
        .exists({ checkFalsy: true })
        .withMessage("endTime query parameter is required")
        .bail()
        .customSanitizer((value) => normalizeIstIsoValue(value))
        .custom((value) => IST_ISO_REGEX.test(value))
        .withMessage("endTime must be an ISO string in IST (+05:30)")
        .bail()
        .custom((value, { req }) => {
            const startMs = parseIstIsoToMs(req.query.startTime)
            const endMs = parseIstIsoToMs(value)
            return Number.isFinite(startMs) && Number.isFinite(endMs) && startMs < endMs
        })
        .withMessage("startTime must be less than endTime"),
    query("operators")
        .exists({ checkFalsy: true })
        .withMessage("operators query parameter is required")
        .bail()
        .customSanitizer((value) => toCsvString(parseCsvValues(value, { lowercase: true, unique: true })))
        .bail()
        .custom((value) => {
            const operators = parseCsvValues(value, { lowercase: true, unique: true })
            return operators.length > 0 && operators.every((operator) => AGGREGATION_OPERATORS.includes(operator))
        })
        .withMessage(`operators must be comma-separated values from: ${AGGREGATION_OPERATORS.join(", ")}`),
    (request, response, next) => {
        const errors = validationResult(request)
        if (!errors.isEmpty()) {
            return response.status(400).json({
                error: "Validation failed",
                details: errors.array().map((item) => ({
                    field: item.path,
                    message: item.msg
                }))
            })
        }

        return next()
    }
]

function sanitizeFileName(value) {
    return String(value).replace(/[^a-zA-Z0-9_-]/g, "_")
}

function getFieldsQuery(sensorList) {
    if (!sensorList || sensorList.length === 0) {
        return "*"
    }

    const selectedFields = new Set()

    sensorList.forEach((sensor) => {
        selectedFields.add(`"${sensor}"`)
        selectedFields.add(`"${sensor}_value_string"`)
    })

    return [...selectedFields].join(", ")
}

function filterRowsBySensors(rows, sensorList) {
    if (sensorList.length === 0) {
        return rows
    }

    return rows.map((row) => {
        const filteredRow = {}

        if (Object.prototype.hasOwnProperty.call(row, "time")) {
            filteredRow.time = row.time
        }

        sensorList.forEach((sensor) => {
            if (Object.prototype.hasOwnProperty.call(row, sensor)) {
                filteredRow[sensor] = row[sensor]
            }

            const stringField = `${sensor}_value_string`
            if (Object.prototype.hasOwnProperty.call(row, stringField)) {
                filteredRow[stringField] = row[stringField]
            }
        })

        return filteredRow
    })
}

function filterRowsForRawStringExport(rows, sensorList) {
    const includeMetadataField = (field) => field === "time" || field === "arrivedAt"
    const shouldExcludeField = (field) => field === "device"

    if (!sensorList || sensorList.length === 0) {
        return rows.map((row) => {
            const filteredRow = {}

            Object.keys(row).forEach((field) => {
                if (!shouldExcludeField(field)) {
                    filteredRow[field] = row[field]
                }
            })

            return filteredRow
        })
    }

    const allowedSensors = new Set(sensorList)

    return rows.map((row) => {
        const filteredRow = {}

        Object.keys(row).forEach((field) => {
            if (includeMetadataField(field)) {
                filteredRow[field] = row[field]
                return
            }

            if (shouldExcludeField(field)) {
                return
            }

            const baseSensorName = field.endsWith("_value_string") ? field.slice(0, -13) : field

            if (allowedSensors.has(baseSensorName)) {
                filteredRow[field] = row[field]
            }
        })

        return filteredRow
    })
}

router.get("/data", dataRouteValidation, async (request, response) => {
    try {
        const {
            device,
            sensorList,
            from,
            to,
            operator,
            page,
            limit,
            offset
        } = request.normalizedQuery

        const fields = getFieldsQuery(sensorList)
        const [dataRows, fullRows, intervalRows] = await Promise.all([
            fetchRows(device, from, to, { fields, order: "DESC", limit, offset }),
            fetchRows(device, null, null, { order: "ASC" }),
            fetchRows(device, from, to, { order: "ASC" })
        ])

        response.json({
            device,
            operator,
            timeRange: {
                startTime: from || null,
                endTime: to || null
            },
            page,
            limit,
            totalRecords: intervalRows.length,
            totalPages: Math.ceil(intervalRows.length / limit),
            count: dataRows.length,
            data: dataRows,
            statistics: {
                fullDataset: buildOperatorStats(fullRows, operator),
                intervalDataset: buildOperatorStats(intervalRows, operator)
            }
        })
    } catch (error) {
        console.error("Data query error:", error.message)
        response.status(error.statusCode || 500).json({ error: error.message || "Failed to query InfluxDB" })
    }
})

router.get("/operators", operatorsRouteValidation, async (request, response) => {
    try {
        const { device, from, to, operator } = request.normalizedQuery

        const [fullRows, intervalRows] = await Promise.all([
            fetchRows(device, null, null, { order: "ASC" }),
            fetchRows(device, from, to, { order: "ASC" })
        ])

        response.json({
            device,
            operator,
            timeRange: {
                startTime: from || null,
                endTime: to || null
            },
            result: {
                fullDataset: buildOperatorStats(fullRows, operator),
                intervalDataset: buildOperatorStats(intervalRows, operator)
            }
        })
    } catch (error) {
        console.error("Operator query error:", error.message)
        response.status(error.statusCode || 500).json({ error: error.message || "Failed to calculate operator" })
    }
})

router.get("/data/excel", excelRouteValidation, async (request, response) => {
    try {
        const { device, sensorList, from, to, operator } = request.normalizedQuery
        const fields = getFieldsQuery(sensorList)

        const rows = await fetchRows(device, from, to, { fields, order: "ASC" })
        const filteredRows = filterRowsBySensors(rows, sensorList)

        const safeDevice = sanitizeFileName(device)
        const fileName = `sensor_report_operators_${safeDevice}_${Date.now()}.xlsx`

        await writeOperatorWorkbook(response, {
            device,
            from,
            to,
            operator,
            filteredRows,
            fullStats: buildOperatorStats(filteredRows, operator),
            intervalStats: buildOperatorStats(filteredRows, operator),
            fileName
        })
    } catch (error) {
        console.error("Excel export error:", error.message)
        response.status(error.statusCode || 500).json({ error: error.message || "Failed to export Excel report" })
    }
})

router.get("/data/excel/raw", rawExcelRouteValidation, async (request, response) => {
    try {
        const { device, sensorList, from, to } = request.normalizedQuery
        const fields = getFieldsQuery(sensorList)

        const rows = await fetchRows(device, from, to, { fields, order: "ASC" })
        const filteredRows = filterRowsForRawStringExport(rows, sensorList)
        const safeDevice = sanitizeFileName(device)
        const fileName = `sensor_raw_${safeDevice}_${Date.now()}.xlsx`

        await writeRawWorkbook(response, {
            device,
            from,
            to,
            filteredRows,
            fileName
        })
    } catch (error) {
        console.error("Raw Excel export error:", error.message)
        response.status(500).json({ error: "Failed to export raw Excel report" })
    }
})

router.get("/aggregation", aggregationRouteValidation, async (request, response) => {
    try {
        const result = await getDynamicAggregation({
            deviceId: request.query.deviceId,
            sensor: request.query.sensor,
            periodicity: request.query.periodicity,
            startTime: request.query.startTime,
            endTime: request.query.endTime,
            operators: request.query.operators
        })

        return response.json(result.dataBySensor || {})
    } catch (error) {
        console.error("Aggregation query error:", error.message)
        return response.status(error.statusCode || 500).json({
            error: error.message || "Failed to aggregate data"
        })
    }
})

module.exports = router