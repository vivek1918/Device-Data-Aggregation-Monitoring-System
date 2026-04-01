const _ = require("lodash")
const { EXCLUDED_OPERATOR_FIELDS, SUPPORTED_OPERATORS } = require("../config/constants")
const { toRoundedNumber, buildNumericOperatorResult } = require("./operatorMath")

function validateOperator(operator) {
    if (!SUPPORTED_OPERATORS.includes(operator)) {
        const supportedText = SUPPORTED_OPERATORS.join(", ")
        throw new Error(`Unsupported operator '${operator}'. Supported values: ${supportedText}`)
    }
}

function getSortedRows(rows) {
    return _.sortBy(rows, (row) => Number(row.time))
}

function toLogicalFieldName(field) {
    if (field.endsWith("_value_string")) {
        return field.slice(0, -13)
    }

    return field
}

function getNumericValueForLogicalField(row, field) {
    const valueString = Number.parseFloat(row[`${field}_value_string`])
    if (Number.isFinite(valueString)) {
        return valueString
    }

    const legacyValue = Number(row[field])
    if (Number.isFinite(legacyValue)) {
        return legacyValue
    }

    return null
}

function getOperatorFieldNames(rows) {
    const fieldNames = new Set()

    rows.forEach((row) => {
        Object.keys(row).forEach((field) => {
            if (field === "time" || field === "device") {
                return
            }

            const logicalField = toLogicalFieldName(field)
            if (!logicalField) {
                return
            }

            if (EXCLUDED_OPERATOR_FIELDS.includes(logicalField)) {
                return
            }

            const numericValue = getNumericValueForLogicalField(row, logicalField)
            if (Number.isFinite(numericValue)) {
                fieldNames.add(logicalField)
            }
        })
    })

    return [...fieldNames]
}

function getNumericValuesForField(rows, field) {
    return rows
        .map((row) => getNumericValueForLogicalField(row, field))
        .filter((value) => Number.isFinite(value))
}

function calculateFirst(sortedRows, field) {
    for (const row of sortedRows) {
        const numericValue = getNumericValueForLogicalField(row, field)
        if (Number.isFinite(numericValue)) {
            return toRoundedNumber(numericValue)
        }
    }

    return null
}

function calculateLast(sortedRows, field) {
    for (let index = sortedRows.length - 1; index >= 0; index -= 1) {
        const numericValue = getNumericValueForLogicalField(sortedRows[index], field)
        if (Number.isFinite(numericValue)) {
            return toRoundedNumber(numericValue)
        }
    }

    return null
}

function buildOperatorValueMap(sortedRows, field) {
    const values = getNumericValuesForField(sortedRows, field)
    const numericStats = buildNumericOperatorResult(values, ["count", "avg", "mean", "min", "max", "consumption"])

    return {
        count: numericStats.count,
        avg: numericStats.avg,
        mean: numericStats.mean,
        min: numericStats.min,
        max: numericStats.max,
        consumption: numericStats.consumption,
        first: calculateFirst(sortedRows, field),
        last: calculateLast(sortedRows, field)
    }
}

function buildOperatorStats(rows, operator = "all") {
    validateOperator(operator)

    const sortedRows = getSortedRows(rows)
    const fieldNames = getOperatorFieldNames(sortedRows)
    const stats = {}

    fieldNames.forEach((field) => {
        const operatorValues = buildOperatorValueMap(sortedRows, field)
        stats[field] = operator === "all" ? operatorValues : operatorValues[operator]
    })

    return stats
}

module.exports = {
    buildOperatorStats
}