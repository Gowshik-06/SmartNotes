const express = require('express');
const cors = require('cors');
require('dotenv').config({ quiet: true });

const app = express();
const PORT = process.env.PORT || 5000;

// Global middleware
app.use(cors());
app.use(express.json());

app.listen(PORT, () => {
  console.log(`Smart Notes server running on http://localhost:${PORT}`);
});
