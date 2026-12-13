const express = require("express");
const { createUsersRouter } = require("./users");

function createMainRouter({ models }) {
  const router = express.Router();
  router.use("/users", createUsersRouter({ User: models?.User }));
  return router;
}

module.exports = { createMainRouter };
