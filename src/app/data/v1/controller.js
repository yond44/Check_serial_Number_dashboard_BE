const multer = require("multer");
const XLSX = require("xlsx");
const moment = require("moment-timezone");
const Data = require("../../../model/data");
const Ticket = require("../../../model/tickets");

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

exports.upload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const companyCode = req.user.company_code;

    if (!companyCode) {
      return res
        .status(400)
        .json({ error: "Company code not found in user profile" });
    }

    // Read the Excel file from buffer
    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });

    // Get the first sheet name
    const sheetName = workbook.SheetNames[0];

    // Get the worksheet
    const worksheet = workbook.Sheets[sheetName];

    // Convert to JSON - Use header: 1 to get array of arrays
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      header: 1, // This returns an array of arrays
      defval: "", // Default value for empty cells
      blankrows: false, // Skip blank rows
    });

    // Process and prepare data for insertion
    const serialNumbers = [];

    // Extract all valid rows from Excel
    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i];

      // Skip empty rows
      if (!row || row.length === 0) continue;

      // Get the value from the first column (index 0) - serial numbers
      const cellValue = row[0];

      if (cellValue) {
        const serialNumber = cellValue.toString().trim();
        if (serialNumber) {
          serialNumbers.push(serialNumber);
        }
      }
    }

    console.log("Extracted serial numbers:", serialNumbers); // Debug log

    if (serialNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid data found in the Excel file",
      });
    }

    // Generate ticket number
    const latestTicket = await Ticket.findOne({ company_code: companyCode })
      .sort({ date: -1 })
      .lean();

    let nextNumber = 1;
    if (latestTicket && latestTicket.ticket_number) {
      const match = latestTicket.ticket_number.match(/(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    const ticketNumber = `${companyCode}-${String(nextNumber).padStart(
      3,
      "0"
    )}`;

    const wibDate = moment().tz("Asia/Jakarta");
    const dateWIB = wibDate.toDate();
    const filterDate = wibDate.format("YYYY-MM-DD");

    const newTicket = await Ticket.create({
      ticket_number: ticketNumber,
      data_count: serialNumbers.length,
      company_code: companyCode,
      status: "Pending",
      failed_serials: [],
      date: dateWIB,
      filter_date: filterDate,
      isSerialDataDeleted: false,
    });

    // Prepare data documents for bulk insert
    const dataDocuments = serialNumbers.map((serial, index) => ({
      ticket_number: ticketNumber,
      serial: serial,
      company_code: companyCode,
      date: dateWIB,
      filter_date: filterDate,
    }));

    const insertedData = await Data.insertMany(dataDocuments);

    res.status(200).json({
      success: true,
      message: `Successfully imported ${insertedData.length} records`,
      ticket: {
        ticket_number: ticketNumber,
        data_count: newTicket.data_count,
        status: newTicket.status,
        date: newTicket.date,
        filter_date: newTicket.filter_date,
      },
      imported_count: insertedData.length,
      // Optional: include first few serials for verification
      sample_serials: serialNumbers.slice(0, 5),
    });
  } catch (error) {
    console.error("Error uploading Excel file:", error);
    res.status(500).json({
      success: false,
      error: "Failed to process Excel file",
      details: error.message,
    });
  }
};

exports.getData = async (req, res) => {
  try {
    const { ticket_number } = req.params;
    console.log("Fetching data for ticket:", ticket_number);

    if (!ticket_number) {
      return res.status(400).json({ error: "Ticket number is required" });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { ticket_number };

    const totalCount = await Data.countDocuments(filter);

    if (totalCount === 0) {
      return res.status(404).json({
        error: "No data found for this ticket",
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

    const data = await Data.find(filter)
      .sort({ data_count: 1 })
      .skip(skip)
      .limit(limit);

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
      ticket_number: ticket_number,
    });
  } catch (error) {
    console.error("Error fetching data:", error);
    res.status(500).json({ error: "Failed to fetch data" });
  }
};

function sumNumber() {}
exports.deleteAllData = async (req, res) => {
  try {
    const { ticket_number } = req.params;

    if (!ticket_number) {
      return res.status(400).json({ error: "Ticket number is required" });
    }

    const result = await Data.deleteMany({ ticket_number: ticket_number });
    const update = await Ticket.findOneAndUpdate(
      { ticket_number: ticket_number },
      { isSerialDataDeleted: true },
      { new: true }
    );

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "No data found for this ticket" });
    }

    res.json({
      message: `Successfully deleted ${result.deletedCount} records for ticket ${ticket_number}`,
      deletedCount: result.deletedCount,
      update: update,
    });
  } catch (error) {
    console.error("Error deleting data:", error);
    res.status(500).json({ error: "Failed to delete data" });
  }
};

// Export the multer middleware for use in routes
exports.uploadMiddleware = upload.single("excel");
