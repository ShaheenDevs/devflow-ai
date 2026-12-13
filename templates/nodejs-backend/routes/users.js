const express = require("express");
const checkAuth = require("../middleware/check_auth");
const { createUserController } = require("../controllers/users");

function createUsersRouter({ User }) {
  const router = express.Router();
  const controller = createUserController({ User });
  router.get("/me", checkAuth, controller.getCurrentUser);
  return router;
}

module.exports = { createUsersRouter };
