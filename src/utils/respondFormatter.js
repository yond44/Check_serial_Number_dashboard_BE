const Logger = require("./logger");

module.exports = {
  // successResponse: (
  //   res,
  //   statusCode,
  //   message,
  //   data,
  //   summary,
  //   req,
  //   action,
  //   download
  // ) => {
  //   const response = {
  //     error: false,
  //     message: message,
  //     data: data || undefined,
  //     summary: summary !== null ? summary : undefined,
  //   };

  //   if (!download) {
  //     res.write(JSON.stringify(response));
  //     return null;
  //   } else {
  //     Logger(req, action);
  //     return response;
  //   }
  // },

  successResponse: (res, statusCode, message, data = null) => {
    const response = {
      error: false,
      message,
      ...(data && { data }),
    };
    try {
      // console.log("Download:", download)
      // console.log("Response object:", res)
      // console.log("Headers already sent:", res.headersSent)
      return !download ? res.status(statusCode).json(response) : null;
    } catch (error) {
      console.error("Error sending response:", error);
    }
  },

  errorResponse: (res, error, statusCode) => {
    let response;
    if (error?.name === "ValidationError") {
      response = {
        error: true,
        message: "Validation failed",
        errors: error.errors,
      };
      return res.status(400).json(response);
    }

    if (statusCode && error) {
      response = {
        error: true,
        message: error,
      };
      return res.status(statusCode).json(response);
    }
    if (statusCode === 404 && error === "") {
      response = {
        error: true,
        message: "Tidak dapat menemukan data",
      };
      return res.status(404).json(response);
    }
    console.log(error);
    response = {
      error: true,
      message: error,
    };
    res.status(500).json(response);
  },
};
