const { AGGREGATION_OPERATORS } = require("../config/constants")
const { checkSchema, validationResult } = require("express-validator")
const { parseCsvValues } = require("../utils/csv")

function createError(message, statusCode = 400) {
    const error = new Error(message)
    error.statusCode = statusCode
    return error
}

const IST_ISO_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?\+05:30$/

function normalizeIstIsoValue(value) {
    return String(value).trim().replace(/\s05:30$/, "+05:30")
}

const aggregationParamSchema = {
    deviceId: {
        in: ["query"],
        exists: {
            options: { checkFalsy: true },
            errorMessage: "deviceId is required"
        },
        trim: true
    },
    sensor: {
        in: ["query"],
        exists: {
            options: { checkFalsy: true },
            errorMessage: "sensor is required"
        },
        customSanitizer: {
            options: (value) => parseCsvValues(value, { unique: true }).join(",")
        },
        custom: {
            options: (value) => parseCsvValues(value, { unique: true }).length > 0,
            errorMessage: "sensor is required"
        }
    },
    periodicity: {
        in: ["query"],
        exists: {
            options: { checkFalsy: true },
            errorMessage: "periodicity is required"
        },
        trim: true,
        toLowerCase: true,
        isIn: {
            options: [["hourly", "daily"]],
            errorMessage: "periodicity must be either 'hourly' or 'daily'"
        }
    },
    startTime: {
        in: ["query"],
        exists: {
            options: { checkFalsy: true },
            errorMessage: "startTime is required"
        },
        customSanitizer: {
            options: normalizeIstIsoValue
        },
        custom: {
            options: (value) => IST_ISO_REGEX.test(value),
            errorMessage: "startTime must be an ISO string in IST (+05:30)"
        }
    },
    endTime: {
        in: ["query"],
        exists: {
            options: { checkFalsy: true },
            errorMessage: "endTime is required"
        },
        customSanitizer: {
            options: normalizeIstIsoValue
        },
        custom: {
            options: (value, { req }) => {
                if (!IST_ISO_REGEX.test(value)) {
                    return false
                }

                const startValue = req.query.startTime
                return Number.isFinite(Date.parse(startValue)) && Date.parse(startValue) < Date.parse(value)
            },
            errorMessage: "endTime must be an ISO string in IST (+05:30) and greater than startTime"
        }
    },
    operators: {
        in: ["query"],
        exists: {
            options: { checkFalsy: true },
            errorMessage: "operators is required"
        },
        customSanitizer: {
            options: (value) => parseCsvValues(value, { lowercase: true, unique: true }).join(",")
        },
        custom: {
            options: (value) => {
                const operators = parseCsvValues(value, { lowercase: true, unique: true })
                return operators.length > 0 && operators.every((operator) => AGGREGATION_OPERATORS.includes(operator))
            },
            errorMessage: `operators must be comma-separated values from: ${AGGREGATION_OPERATORS.join(", ")}`
        }
    }
}

async function validateAggregationParams(params) {
    const request = {
        query: {
            ...params
        }
    }

    const validators = checkSchema(aggregationParamSchema)
    await Promise.all(validators.map((validator) => validator.run(request)))
    const errors = validationResult(request)

    if (!errors.isEmpty()) {
        const details = errors.array().map((error) => `${error.path}: ${error.msg}`).join("; ")
        throw createError(`Validation failed. ${details}`, 400)
    }

    return request.query
}

module.exports = {
    createError,
    validateAggregationParams,
    IST_ISO_REGEX,
    normalizeIstIsoValue
}
