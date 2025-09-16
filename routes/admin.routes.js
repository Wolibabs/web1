const express = require("express");
const { isAuthenticated } = require("../utils/auth");
const { getAllUsers, promoteToAdmin} = require("../controller/admin.controller");

const route = express.Router();


route.get("/getAllUsers", isAuthenticated, getAllUsers);
// route.get("/getAllUsers", getAllUsers);

route.put("/promote", isAuthenticated, promoteToAdmin);

module.exports = route;


