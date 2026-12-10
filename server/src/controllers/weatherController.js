const { getWeather } = require("../services/weatherService");

exports.getComplexWeather = async (req, res, next) => {
  try {
    const city = req.query.city || process.env.DEFAULT_CITY || "Bengaluru";
    const weather = await getWeather(city);
    res.json({ weather });
  } catch (error) {
    next(error);
  }
};
