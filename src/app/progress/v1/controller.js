const Imei = require("../../../model/imei");
const Ticket = require("../../../model/tickets");
const ExcelJS = require("exceljs");
const { formatTimestamp } = require("../../../utils/dateFormater");

exports.list = async (req, res) => {
  try {
    // Get pagination parameters from query string
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { ticket_number } = req.query;

    const isSuperAdmin = req.user.superadmin === "1";

    let targetTicket;

    if (ticket_number) {
      // If ticket_number is provided, find that specific ticket
      const ticketFilter = isSuperAdmin
        ? { ticket_number }
        : { ticket_number, company_code: req.user.company_code };

      targetTicket = await Ticket.findOne(ticketFilter).sort({ date: -1 });
    } else {
      // If no ticket_number provided, get the latest ticket
      const ticketFilter = isSuperAdmin
        ? {}
        : { company_code: req.user.company_code };

      targetTicket = await Ticket.findOne(ticketFilter).sort({ date: -1 });
    }

    if (!targetTicket) {
      return res.json({
        data: [],
        pagination: {
          currentPage: page,
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: limit,
          hasNextPage: false,
          hasPrevPage: false,
        },
      });
    }

    // Build IMEI query filter
    const imeiFilter = isSuperAdmin
      ? { ticket_number: targetTicket.ticket_number }
      : {
          company_code: req.user.company_code,
          ticket_number: targetTicket.ticket_number,
        };

    // Get total count for pagination info
    const totalCount = await Imei.countDocuments(imeiFilter);

    // Get paginated data
    const data = await Imei.find(imeiFilter)
      .select("-status -company_code -Error_Message -__v -_id")
      .skip(skip)
      .limit(limit);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      data,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: totalCount,
        itemsPerPage: limit,
        hasNextPage,
        hasPrevPage,
      },
      ticket: {
        ticket_number: targetTicket.ticket_number,
        status: targetTicket.status,
      },
    });
  } catch (error) {
    console.error("Error fetching IMEI data:", error);
    res.status(500).json({ error: "Failed to fetch IMEI data" });
  }
};

exports.count = async (req, res) => {
  const done = await Imei.countDocuments({
    company_code: req.user.company_code,
  });
  res.json({ done });
};

exports.deleteAll = async (req, res) => {
  const { ticket_number } = req.params;

  if (!ticket_number) {
    return res.status(400).json({ error: "Ticket number is required" });
  }

  const { deletedCount } = await Imei.deleteMany({ticket_number: ticket_number});
  const update = await Ticket.findOneAndUpdate(
    { ticket_number: ticket_number },
    { isCoverageDataDeleted: true },
    { new: true }
  );

  res.json({ 
    deleted: deletedCount,
    update: update,
  });
};

exports.download = async (req, res) => {
  try {
    const isSuperAdmin = req.user.superadmin === "1";
    const { ticket_number, status, format } = req.query;

    // Build base query based on user permissions
    let query = isSuperAdmin ? {} : { company_code: req.user.company_code };

    // Add ticket number filter if provided
    if (ticket_number) {
      query.ticket_number = ticket_number;
    } else {
      // If no ticket specified, get the latest ticket for the user
      const ticketFilter = isSuperAdmin
        ? {}
        : { company_code: req.user.company_code };

      const latestTicket = await Ticket.findOne(ticketFilter).sort({
        date: -1,
      });
      if (latestTicket) {
        query.ticket_number = latestTicket.ticket_number;
      }
    }

    // Handle status filter from query parameter
    if (status) {
      if (status === "active") {
        query.activation_status = "Activated";
      } else if (status === "inactive") {
        query.activation_status = { $ne: "Activated" };
      }
      // If status === 'all' or any other value, no status filter is applied
    }

    const data = await Imei.find(query)
      .select("-status -Status -company_code -Error_Message -__v -_id")
      .lean();

    // Check if there's any data
    if (!data || data.length === 0) {
      return res
        .status(404)
        .json({ message: "No data found for the selected filter" });
    }

    // Add timestamp to each record
    const dataWithTimestamp = data.map((item) => ({
      ...item,
      timestamp: item.timestamp
        ? formatTimestamp(item.timestamp)
        : formatTimestamp(new Date().toLocaleString()),
    }));

    if (format === "excel") {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("IMEI", {
        properties: { tabColor: { argb: "FF00FF00" } },
        views: [{ state: "frozen", xSplit: 0, ySplit: 3 }],
      });

      // Build title text with ticket info
      let titleText = "IMEI Data Export";
      if (query.ticket_number) {
        titleText += ` - Ticket: ${query.ticket_number}`;
      }
      if (status === "active") {
        titleText += " - Active Only";
      } else if (status === "inactive") {
        titleText += " - Inactive Only";
      } else {
        titleText += " - All Data";
      }

      // Add title row (row 1)
      ws.mergeCells("A1:J1"); // J for 10 columns (added ticket_number)
      const titleCell = ws.getCell("A1");
      titleCell.value = titleText;
      titleCell.font = {
        name: "Arial",
        size: 16,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      titleCell.alignment = { vertical: "middle", horizontal: "center" };
      titleCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4B5563" },
      };
      ws.getRow(1).height = 30;

      // Add export information row (row 2)
      ws.mergeCells("A2:J2");
      const infoCell = ws.getCell("A2");
      const currentTimestamp =
        dataWithTimestamp[0]?.timestamp ||
        formatTimestamp(new Date().toLocaleString());
      infoCell.value = `Exported on: ${currentTimestamp} | Total Records: ${data.length}`;
      infoCell.font = {
        italic: true,
        size: 10,
        color: { argb: "FF6B7280" },
      };
      infoCell.alignment = { horizontal: "center", vertical: "middle" };
      infoCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF3F4F6" },
      };
      ws.getRow(2).height = 20;

      // Define columns - Filter out excluded fields
      const columnsToExclude = ["status", "Status"];

      // Define custom column order (added ticket_number)
      const columnOrder = [
        "serial_number",
        "type",
        "activation_status",
        "purchase_date",
        "warranty_title",
        "coverage_start_date",
        "coverage_end_date",
        "coverage_expires",
        "timestamp",
      ];

      // Get all available keys from data
      const availableKeys = Object.keys(dataWithTimestamp[0] || {}).filter(
        (key) => !columnsToExclude.includes(key)
      );

      // Use custom order if available, otherwise use all keys
      const keysToUse = columnOrder.filter((key) =>
        availableKeys.includes(key)
      );

      // Create column headers manually (row 3)
      const headers = [];
      const columnConfigs = [];

      keysToUse.forEach((key) => {
        let headerName;
        let width = 15;

        switch (key) {
          case "ticket_number":
            headerName = "Ticket Number";
            width = 18;
            break;
          case "serial_number":
            headerName = "Serial Number";
            width = 20;
            break;
          case "type":
            headerName = "Device Type";
            width = 25;
            break;
          case "activation_status":
            headerName = "Activation Status";
            width = 18;
            break;
          case "purchase_date":
            headerName = "Purchase Date";
            width = 18;
            break;
          case "warranty_title":
            headerName = "Warranty Type";
            width = 20;
            break;
          case "coverage_start_date":
            headerName = "Coverage Information";
            width = 22;
            break;
          case "coverage_end_date":
            headerName = "Coverage End";
            width = 18;
            break;
          case "coverage_expires":
            headerName = "Days Until Expiry";
            width = 18;
            break;
          case "timestamp":
            headerName = "Fetched At";
            width = 22;
            break;
          default:
            headerName = key
              .replace(/_/g, " ")
              .replace(/\b\w/g, (l) => l.toUpperCase());
        }

        headers.push(headerName);
        columnConfigs.push({ key, headerName, width });
      });

      // Add header row manually (row 3)
      const headerRow = ws.addRow(headers);
      headerRow.height = 25;
      headerRow.font = {
        name: "Arial",
        size: 12,
        bold: true,
        color: { argb: "FFFFFFFF" },
      };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF1F2937" },
      };
      headerRow.alignment = { vertical: "middle", horizontal: "center" };

      // Set column widths
      columnConfigs.forEach((config, index) => {
        ws.getColumn(index + 1).width = config.width;
      });

      // Add data rows with alternating colors and conditional formatting
      dataWithTimestamp.forEach((item, index) => {
        const rowData = columnConfigs.map(
          (config) => item[config.key] || "N/A"
        );
        const dataRow = ws.addRow(rowData);

        // Alternate row colors
        if (index % 2 === 0) {
          dataRow.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF3F4F6" },
          };
        }

        // Center align all cells
        dataRow.alignment = { vertical: "middle", horizontal: "center" };
        dataRow.font = { name: "Arial", size: 11 };

        // Special formatting for coverage_expires column
        const expiresColIndex = columnConfigs.findIndex(
          (config) => config.key === "coverage_expires"
        );
        if (expiresColIndex !== -1) {
          const expiresCell = dataRow.getCell(expiresColIndex + 1);
          const expiresValue = item.coverage_expires;

          if (expiresValue === "Expired") {
            expiresCell.font = {
              name: "Arial",
              size: 11,
              color: { argb: "FFDC2626" },
              bold: true,
            };
          } else if (expiresValue === "Expires today") {
            expiresCell.font = {
              name: "Arial",
              size: 11,
              color: { argb: "FFF59E0B" },
              bold: true,
            };
          } else if (expiresValue && expiresValue.includes("days")) {
            const days = parseInt(expiresValue);
            if (days <= 30) {
              expiresCell.font = {
                name: "Arial",
                size: 11,
                color: { argb: "FFF59E0B" },
              };
            } else if (days > 30) {
              expiresCell.font = {
                name: "Arial",
                size: 11,
                color: { argb: "FF10B981" },
              };
            }
          }
        }

        // Highlight activation status
        const statusColIndex = columnConfigs.findIndex(
          (config) => config.key === "activation_status"
        );
        if (statusColIndex !== -1) {
          const statusCell = dataRow.getCell(statusColIndex + 1);
          if (item.activation_status === "Activated") {
            statusCell.font = {
              name: "Arial",
              size: 11,
              color: { argb: "FF10B981" },
              bold: true,
            };
          } else {
            statusCell.font = {
              name: "Arial",
              size: 11,
              color: { argb: "FF6B7280" },
            };
          }
        }

        // Style the timestamp column
        const timestampColIndex = columnConfigs.findIndex(
          (config) => config.key === "timestamp"
        );
        if (timestampColIndex !== -1) {
          const timestampCell = dataRow.getCell(timestampColIndex + 1);
          timestampCell.font = {
            name: "Arial",
            size: 11,
            color: { argb: "FF6B7280" },
            italic: true,
          };
        }
      });

      // Add borders to all cells
      const lastRow = ws.lastRow.number;
      const lastColumn = columnConfigs.length;

      for (let row = 1; row <= lastRow; row++) {
        for (let col = 1; col <= lastColumn; col++) {
          const cell = ws.getRow(row).getCell(col);
          cell.border = {
            top: { style: "thin", color: { argb: "FFD1D5DB" } },
            left: { style: "thin", color: { argb: "FFD1D5DB" } },
            bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
            right: { style: "thin", color: { argb: "FFD1D5DB" } },
          };
        }
      }

      // Add filters to header row
      ws.autoFilter = {
        from: { row: 3, column: 1 },
        to: { row: 3, column: lastColumn },
      };

      // Set print options
      ws.pageSetup = {
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      };

      // Generate filename with timestamp, ticket, and status
      let filename = "imei_export";
      if (query.ticket_number) {
        filename += `_${query.ticket_number}`;
      }
      if (status === "active") {
        filename += "_active";
      } else if (status === "inactive") {
        filename += "_inactive";
      }
      filename += `_${new Date().toISOString().split("T")[0]}.xlsx`;

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
      await wb.xlsx.write(res);
      res.end();
    } else {
      // JSON export
      res.setHeader("Content-Type", "application/json");

      let filename = "imei";
      if (query.ticket_number) {
        filename += `_${query.ticket_number}`;
      }
      if (status === "active") {
        filename += "_active";
      } else if (status === "inactive") {
        filename += "_inactive";
      }
      filename += ".json";

      res.setHeader("Content-Disposition", `attachment; filename=${filename}`);

      res.json(dataWithTimestamp);
    }
  } catch (error) {
    console.error("Error in download:", error);
    res.status(500).json({ error: "Failed to download data" });
  }
};
