const formatTimestamp = (timestamp) => {
  console.log(`Formatting timestamp: ${timestamp}`);
  if (!timestamp) return "N/A";

  try {
    // Handle the format "18/07/2025, 22.54.17"
    if (timestamp.includes(", ")) {
      const [datePart, timePart] = timestamp.split(", ");
      const [day, month, year] = datePart.split("/");
      const [hours, minutes] = timePart.split(".");

      const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      const monthName = months[parseInt(month) - 1];

      // Format: "Jul 18, 2025 • 22:54" - using the exact time from the string
      return `${monthName} ${parseInt(day)}, ${year} • ${hours}:${minutes}`;
    }

    return timestamp;
  } catch (error) {
    return timestamp;
  }
};

module.exports = { formatTimestamp };
