const ExcelJS = require("exceljs")

function addSelectedOperatorRows(sheet, stats, operator, scopeLabel) {
    Object.entries(stats).forEach(([field, value]) => {
        sheet.addRow({
            scope: scopeLabel,
            field,
            operator,
            value
        })
    })
}

function addAllOperatorRows(sheet, stats, scopeLabel) {
    Object.entries(stats).forEach(([field, value]) => {
        sheet.addRow({
            scope: scopeLabel,
            field,
            count: value.count,
            avg: value.avg,
            mean: value.mean,
            min: value.min,
            max: value.max,
            consumption: value.consumption,
            first: value.first,
            last: value.last
        })
    })
}

async function writeOperatorWorkbook(response, payload) {
    const {
        device,
        from,
        to,
        operator,
        filteredRows,
        fullStats,
        intervalStats,
        fileName
    } = payload

    const workbook = new ExcelJS.Workbook()
    workbook.creator = "Infulx_IOT"
    workbook.created = new Date()

    const overviewSheet = workbook.addWorksheet("OperatorReport")

    if (operator === "all") {
        overviewSheet.columns = [
            { header: "SCOPE", key: "scope", width: 18 },
            { header: "FIELD", key: "field", width: 18 },
            { header: "COUNT", key: "count", width: 12 },
            { header: "AVG", key: "avg", width: 14 },
            { header: "MEAN", key: "mean", width: 14 },
            { header: "MIN", key: "min", width: 14 },
            { header: "MAX", key: "max", width: 14 },
            { header: "CONSUMPTION", key: "consumption", width: 18 },
            { header: "FIRST", key: "first", width: 14 },
            { header: "LAST", key: "last", width: 14 }
        ]

        addAllOperatorRows(overviewSheet, fullStats, "FULL_DATASET")
        addAllOperatorRows(overviewSheet, intervalStats, "INTERVAL")
    } else {
        overviewSheet.columns = [
            { header: "SCOPE", key: "scope", width: 18 },
            { header: "FIELD", key: "field", width: 18 },
            { header: "OPERATOR", key: "operator", width: 18 },
            { header: "VALUE", key: "value", width: 18 }
        ]

        addSelectedOperatorRows(overviewSheet, fullStats, operator, "FULL_DATASET")
        addSelectedOperatorRows(overviewSheet, intervalStats, operator, "INTERVAL")
    }

    if (overviewSheet.rowCount === 1) {
        overviewSheet.addRow({ scope: "n/a", field: "No numeric data" })
    }

    const detailsSheet = workbook.addWorksheet("RequestDetails")
    detailsSheet.columns = [
        { header: "KEY", key: "key", width: 20 },
        { header: "VALUE", key: "value", width: 40 }
    ]
    detailsSheet.addRow({ key: "device", value: device })
    detailsSheet.addRow({ key: "startTime", value: from || "ALL" })
    detailsSheet.addRow({ key: "endTime", value: to || "ALL" })
    detailsSheet.addRow({ key: "operator", value: operator })

    const dataSheet = workbook.addWorksheet("FilteredData")
    if (filteredRows.length > 0) {
        dataSheet.columns = Object.keys(filteredRows[0]).map((key) => ({
            header: key,
            key,
            width: 16
        }))
        filteredRows.forEach((row) => dataSheet.addRow(row))
    } else {
        dataSheet.columns = [{ header: "message", key: "message", width: 36 }]
        dataSheet.addRow({ message: "No data found for selected time range" })
    }

    response.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    response.setHeader("Content-Disposition", `attachment; filename=${fileName}`)

    await workbook.xlsx.write(response)
    response.end()
}

async function writeRawWorkbook(response, payload) {
    const { device, from, to, filteredRows, fileName } = payload
    const workbook = new ExcelJS.Workbook()
    workbook.creator = "Infulx_IOT"
    workbook.created = new Date()

    const dataSheet = workbook.addWorksheet("RawIntervalData")
    dataSheet.addRow(["device", device])
    dataSheet.addRow(["startTime", from || "ALL"])
    dataSheet.addRow(["endTime", to || "ALL"])
    dataSheet.addRow([])

    if (filteredRows.length > 0) {
        const columns = Object.keys(filteredRows[0])
        dataSheet.addRow(columns)
        filteredRows.forEach((row) => {
            dataSheet.addRow(columns.map((key) => row[key]))
        })
    } else {
        dataSheet.addRow(["No data found for selected time range"])
    }

    response.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    response.setHeader("Content-Disposition", `attachment; filename=${fileName}`)

    await workbook.xlsx.write(response)
    response.end()
}

module.exports = {
    writeOperatorWorkbook,
    writeRawWorkbook
}