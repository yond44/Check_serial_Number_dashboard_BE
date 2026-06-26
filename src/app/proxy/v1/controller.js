const Proxies = require("../../../model/proxy"); // Adjust path as needed
const moment = require("moment-timezone");

exports.upload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Get dates
    const wibDate = moment().tz("Asia/Jakarta");
    const dateWIB = wibDate.toDate();
    const filterDate = wibDate.format("YYYY-MM-DD");

    // Calculate expire date (current time + 22 hours)
    const expireDate = wibDate.add(20, "hours").toDate();

    // Read the txt file content
    const fileContent = req.file.buffer.toString("utf-8");

    // Split by lines and filter out empty lines
    const proxies = fileContent
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (proxies.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid proxies found in the file",
      });
    }

    // Find the latest proxy set to determine the next letter
    // Get all existing proxy sets
    const existingProxySets = await Proxies.find({}, { proxy_set: 1 })
      .lean()
      .exec();

    // Extract all used letters/combinations
    const usedLetters = existingProxySets
      .map((p) => p.proxy_set)
      .filter((p) => p && p.startsWith("SET-"))
      .map((p) => p.replace("SET-", ""))
      .filter((p) => /^[A-Z]+$/.test(p)); // Only keep valid letter combinations

    // Function to get next letter combination
    const getNextLetter = (current) => {
      if (!current) return "A";
      if (current === "Z") return "AA";

      if (current.length === 1) {
        return String.fromCharCode(current.charCodeAt(0) + 1);
      } else {
        let letters = current.split("");
        let carry = true;
        for (let i = letters.length - 1; i >= 0 && carry; i--) {
          if (letters[i] === "Z") {
            letters[i] = "A";
          } else {
            letters[i] = String.fromCharCode(letters[i].charCodeAt(0) + 1);
            carry = false;
          }
        }
        if (carry) {
          letters.unshift("A");
        }
        return letters.join("");
      }
    };

    // Find the first available letter starting from 'A'
    let nextLetter = "A";
    const usedSet = new Set(usedLetters);

    while (usedSet.has(nextLetter)) {
      nextLetter = getNextLetter(nextLetter);
    }

    const proxySetName = `SET-${nextLetter}`;

    // Create new proxy document
    const newProxySet = await Proxies.create({
      proxy_set: proxySetName,
      expire_date: expireDate,
      proxies: proxies,
      proxies_count: proxies.length,
      date: dateWIB,
      filter_date: filterDate,
    });

    res.status(200).json({
      success: true,
      message: `Successfully imported ${proxies.length} proxies`,
      data: {
        proxy_set: newProxySet.proxy_set,
        proxy_count: proxies.length,
        proxies_count: proxies.length,
        expire_date: newProxySet.expire_date,
        date: newProxySet.date,
        filter_date: newProxySet.filter_date,
        sample_proxies: proxies.slice(0, 5),
      },
    });
  } catch (error) {
    console.error("Error uploading proxy file:", error);
    res.status(500).json({
      success: false,
      error: "Failed to process proxy file",
      details: error.message,
    });
  }
};

// Alternative: Delete by ID
exports.deleteSet = async (req, res) => {
  try {
    const { proxy_set } = req.params; // or req.body depending on your preference

    if (!proxy_set) {
      return res.status(400).json({
        success: false,
        error: "Proxy set name is required",
      });
    }

    // Find and delete the proxy set
    const deletedProxySet = await Proxies.findOneAndDelete({
      proxy_set: proxy_set,
    });

    if (!deletedProxySet) {
      return res.status(404).json({
        success: false,
        error: "Proxy set not found",
      });
    }

    res.status(200).json({
      success: true,
      message: `Successfully deleted proxy set: ${proxy_set}`,
      data: {
        proxy_set: deletedProxySet.proxy_set,
        proxy_count: deletedProxySet.proxies.length,
        deleted_at: new Date(),
      },
    });
  } catch (error) {
    console.error("Error deleting proxy set:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete proxy set",
      details: error.message,
    });
  }
};

exports.list = async (req, res) => {
  try {
    // Get current WIB time
    const currentWIB = moment().tz("Asia/Jakarta").toDate();

    // Fetch all proxy sets
    const proxySets = await Proxies.find({})
      .select("proxy_set expire_date proxies proxies_count date filter_date") // Select specific fields
      .sort({ date: -1 }) // Sort by newest first
      .lean();

    // Add status based on expiration
    const proxySetsWithStatus = proxySets.map((proxySet) => {
      const status =
        currentWIB >= new Date(proxySet.expire_date) ? "Inactive" : "Active";

      return {
        ...proxySet,
        status,
        // Optional: Add remaining time for active sets
        remaining_time:
          status === "Active"
            ? moment(proxySet.expire_date)
                .diff(moment(currentWIB), "hours", true)
                .toFixed(2) + " hours"
            : null,
      };
    });

    // Calculate summary statistics
    const summary = {
      total: proxySetsWithStatus.length,
      active: proxySetsWithStatus.filter((p) => p.status === "Active").length,
      inactive: proxySetsWithStatus.filter((p) => p.status === "Inactive")
        .length,
      total_proxies: proxySetsWithStatus.reduce(
        (sum, p) => sum + (p.proxies_count || 0),
        0
      ),
    };

    res.status(200).json({
      success: true,
      summary,
      data: proxySetsWithStatus,
    });
  } catch (error) {
    console.error("Error fetching proxy sets:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch proxy sets",
      details: error.message,
    });
  }
};

// Alternative with pagination
exports.listWithPagination = async (req, res) => {
  try {
    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Filter parameters
    const { status: filterStatus } = req.query;

    // Get current WIB time
    const currentWIB = moment().tz("Asia/Jakarta").toDate();

    // Get total count
    const totalCount = await Proxies.countDocuments({});

    // Fetch proxy sets with pagination
    const proxySets = await Proxies.find({})
      .select("proxy_set expire_date proxies_count proxies date filter_date")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Add status and filter if needed
    let proxySetsWithStatus = proxySets.map((proxySet) => {
      const status =
        currentWIB >= new Date(proxySet.expire_date) ? "Inactive" : "Active";

      return {
        ...proxySet,
        status,
        remaining_time:
          status === "Active"
            ? moment(proxySet.expire_date)
                .diff(moment(currentWIB), "hours", true)
                .toFixed(2) + " hours"
            : null,
        expire_date_formatted: moment(proxySet.expire_date)
          .tz("Asia/Jakarta")
          .format("YYYY-MM-DD HH:mm:ss"),
        date_formatted: moment(proxySet.date)
          .tz("Asia/Jakarta")
          .format("YYYY-MM-DD HH:mm:ss"),
      };
    });

    // Apply status filter if provided
    if (filterStatus && ["Active", "Inactive"].includes(filterStatus)) {
      proxySetsWithStatus = proxySetsWithStatus.filter(
        (p) => p.status === filterStatus
      );
    }

    // Calculate summary
    const allProxySets = await Proxies.find({})
      .select("expire_date proxies_count")
      .lean();

    const summary = {
      total: allProxySets.length,
      active: allProxySets.filter((p) => currentWIB < new Date(p.expire_date))
        .length,
      inactive: allProxySets.filter(
        (p) => currentWIB >= new Date(p.expire_date)
      ).length,
      total_proxies: allProxySets.reduce(
        (sum, p) => sum + (p.proxies_count || 0),
        0
      ),
    };

    res.status(200).json({
      success: true,
      summary,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(totalCount / limit),
        per_page: limit,
        total_items: totalCount,
        has_next: page < Math.ceil(totalCount / limit),
        has_prev: page > 1,
      },
      data: proxySetsWithStatus,
    });
  } catch (error) {
    console.error("Error fetching proxy sets:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch proxy sets",
      details: error.message,
    });
  }
};

// Get single proxy set with full details
exports.getProxySet = async (req, res) => {
  try {
    const { proxy_set } = req.params;

    if (!proxy_set) {
      return res.status(400).json({
        success: false,
        error: "Proxy set name is required",
      });
    }

    // Get current WIB time
    const currentWIB = moment().tz("Asia/Jakarta").toDate();

    const proxySet = await Proxies.findOne({ proxy_set }).lean();

    if (!proxySet) {
      return res.status(404).json({
        success: false,
        error: "Proxy set not found",
      });
    }

    const status =
      currentWIB >= new Date(proxySet.expire_date) ? "Inactive" : "Active";

    res.status(200).json({
      success: true,
      data: {
        ...proxySet,
        status,
        remaining_time:
          status === "Active"
            ? moment(proxySet.expire_date)
                .diff(moment(currentWIB), "hours", true)
                .toFixed(2) + " hours"
            : null,
        expire_date_formatted: moment(proxySet.expire_date)
          .tz("Asia/Jakarta")
          .format("YYYY-MM-DD HH:mm:ss"),
        date_formatted: moment(proxySet.date)
          .tz("Asia/Jakarta")
          .format("YYYY-MM-DD HH:mm:ss"),
      },
    });
  } catch (error) {
    console.error("Error fetching proxy set:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch proxy set",
      details: error.message,
    });
  }
};
