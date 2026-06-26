const Client = require("../../../model/client");

// Helper to generate unique company_code
const generateCompanyCode = async () => {
  const prefix = "ENZ";
  const lastClient = await Client.findOne()
    .sort({ company_code: -1 })
    .select("company_code");

  let nextNumber = 1;
  if (lastClient?.company_code) {
    const numPart = parseInt(lastClient.company_code.slice(3));
    nextNumber = numPart + 1;
  }

  const padded = String(nextNumber).padStart(3, "0");
  return `${prefix}${padded}`;
};

// Create new client
exports.create = async (req, res) => {
  const { company_name } = req.body;
  if (!company_name) {
    return res.status(400).json({ message: "company_name is required" });
  }

  const company_code = await generateCompanyCode();

  const client = await Client.create({
    company_name,
    status: 1,
    company_code,
  });

  res.status(201).json(client);
};

// List all clients
exports.all = async (req, res) => {
  const { status } = req.query
  const clients = await Client.find({status : status}).sort({ _id : -1 });
  res.json(clients);
};

// List with pagination
exports.list = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const totalItems = await Client.countDocuments();
    const clients = await Client.find()
      .sort({ company_name: 1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalItems / limit);

    res.json({
      data: clients,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    console.error("Error fetching clients:", err);
    res.status(500).json({ error: "Failed to fetch clients" });
  }
};


// Update a client
exports.update = async (req, res) => {
  const { id } = req.params;
  const { company_name } = req.body;

  const updated = await Client.findByIdAndUpdate(
    id,
    { company_name },
    { new: true }
  );

  if (!updated) {
    return res.status(404).json({ message: "Client not found" });
  }

  res.json(updated);
};

// Change a client status
exports.statusChange = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const updated = await Client.findByIdAndUpdate(
    id,
    { status },
    { new: true }
  );

  if (!updated) {
    return res.status(404).json({ message: "Client not found" });
  }

  res.json(updated);
};

// Delete a client
exports.delete = async (req, res) => {
  const { id } = req.params;

  const deleted = await Client.findByIdAndDelete(id);

  if (!deleted) {
    return res.status(404).json({ message: "Client not found" });
  }

  res.json({ deleted: true });
};
