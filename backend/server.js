require("dotenv").config();

const cors = require("cors");
const express = require("express");

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({ message: "MediSlot API is running" });
});

app.listen(port, () => {
  console.log(`MediSlot API listening on port ${port}`);
});
