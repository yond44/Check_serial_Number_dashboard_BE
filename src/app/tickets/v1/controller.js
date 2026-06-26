const Ticket = require("../../../model/tickets");
const Imei = require("../../../model/imei");
const moment = require("moment-timezone");
exports.create = async (req, res) => {
  try {
    const companyCode = req.body.company_code;

    // Get the latest ticket for this company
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
      data_count: req.body.data_count,
      company_code: companyCode,
      date: dateWIB,
      filter_date: filterDate,
    });

    res.status(201).json(newTicket);
  } catch (err) {
    console.error("Failed to create ticket:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.list = async (req, res) => {
  const { company_code } = req.query;
  const filter = { company_code: company_code || { $ne: null } };
  const tickets = await Ticket.find(filter).sort({
    _id: -1,
  });
  res.json(tickets);
};

exports.ticketNumberList = async (req, res) => {
  const { company_code } = req.query;
  const { serial_deleted } = req.query;
  const { coverage_deleted } = req.query;

  const filter =
    req.user.superadmin === "1"
      ? { company_code: company_code || { $ne: null }, isSerialDataDeleted: serial_deleted ? serial_deleted === "true" : { $ne: null },
      isCoverageDataDeleted: coverage_deleted ? coverage_deleted === "true" : { $ne: null}, }
      : { company_code: req.user.company_code, isSerialDataDeleted: serial_deleted ? serial_deleted === "true" : { $ne: null },
      isCoverageDataDeleted: coverage_deleted ? coverage_deleted === "true" : { $ne: null}, };

  const tickets = await Ticket.find(
    filter,
    { ticket_number: 1 },
    
  ).sort({
    _id: -1,
  });

  res.json(tickets);
};

exports.delete = async (req, res) => {
  const { id } = req.params;
  await Ticket.deleteOne({ _id: id });
  res.json({ deleted: true });
};

exports.update = async (req, res) => {
  const { id } = req.params;

  // Prevent certain fields from being updated
  const body = { ...req.body };

  try {
    const updated = await Ticket.findOneAndUpdate({ _id: id }, body, {
      new: true,
    });

    if (!updated) {
      return res
        .status(404)
        .json({ message: "Ticket not found or access denied" });
    }

    res.json(updated);
  } catch (err) {
    console.error("Update failed:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.updateStatus = async (req, res) => {
  const { ticket_number } = req.params;
  const { status } = req.body;
  console.log("Updating ticket status...", status, ticket_number);
  const ticket = await Ticket.findOne({
    ticket_number: ticket_number,
  });
  console.log("Current ticket:", ticket);
  const updated = await Ticket.findOneAndUpdate(
    { ticket_number: ticket_number },
    { status },
    { new: true }
  );
  res.json(updated);
};

exports.updateFailedSerials = async (req, res) => {
  const { ticket_number } = req.params;
  const { failed_serials } = req.body;
  const updated = await Ticket.findOneAndUpdate(
    { ticket_number: ticket_number },
    { failed_serials },
    { new: true }
  );
  res.json(updated);
};

exports.last = async (req, res) => {
  const last = await Ticket.findOne({
    ticket_number: req.query.ticket_number,
  });
  if (!last) return res.status(404).json({ message: "No ticket" });
  res.json(last);
};

exports.progress = async (req, res) => {
  const isSuperAdmin = req.user.superadmin === "1";
  const { ticket_number } = req.query;

  // Build query filters
  const baseFilter = { ticket_number };
  const userFilter = isSuperAdmin
    ? baseFilter
    : { ...baseFilter, company_code: req.user.company_code };

  // Get ticket and count
  const ticket = await Ticket.findOne(userFilter).sort({ date: -1 });
  const done = await Imei.countDocuments(userFilter);

  const total = ticket?.data_count || 0;

  res.json({
    total,
    done,
    percent: total ? Math.round((done / total) * 100) : 0,
    status: ticket?.status || "pending",
  });
};

exports.allProgress = async (req, res) => {
  const isSuperAdmin = req.user.superadmin === "1";
  const { company_code, serial_deleted, coverage_deleted } = req.query;

  // Define the filter for ticket list
  const filter = isSuperAdmin
    ? {
        company_code: company_code || { $ne: null },
        isSerialDataDeleted: serial_deleted ? serial_deleted === "true" : { $ne: null },
        isCoverageDataDeleted: coverage_deleted ? coverage_deleted === "true" : { $ne: null },
      }
    : {
        company_code: req.user.company_code,
        isSerialDataDeleted: serial_deleted ? serial_deleted === "true" : { $ne: null },
        isCoverageDataDeleted: coverage_deleted ? coverage_deleted === "true" : { $ne: null },
      };

  try {
    // Get all ticket numbers
    const tickets = await Ticket.find(filter).sort({ _id: -1 });

    // Generate progress for each ticket
    const result = await Promise.all(
      tickets.map(async (ticket) => {
        const imeiFilter = isSuperAdmin
          ? { ticket_number: ticket.ticket_number }
          : { ticket_number: ticket.ticket_number, company_code: req.user.company_code };

        const done = await Imei.countDocuments(imeiFilter);
        const total = ticket.data_count || 0;
        const percent = total ? Math.round((done / total) * 100) : 0;

        return {
          _id: ticket._id,
          ticket_number: ticket.ticket_number,
          data_count: ticket.data_count,
          company_code: ticket.company_code,
          discount: ticket.discount,
          price: ticket.price,
          current_dollar_price: ticket.current_dollar_price,
          date: ticket.date,
          total,
          done,
          percent,
          status: ticket.status || "pending",
        };
      })
    );

    res.json(result);
  } catch (error) {
    console.error("Error in allProgress:", error);
    res.status(500).json({ message: "Server error", error });
  }
};



