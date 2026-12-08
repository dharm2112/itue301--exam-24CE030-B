const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri === "your_mongodb_connection_string") {
    throw new Error(
      "Set MONGO_URI in the backend .env file before connecting to MongoDB.",
    );
  }

  await mongoose.connect(mongoUri, { dbName: "medislot" });
  console.log("MongoDB connected to the medislot database");
};

module.exports = connectDB;
